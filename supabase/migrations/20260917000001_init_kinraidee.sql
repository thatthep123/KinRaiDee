-- ====================================================================
-- KinRaiDee Database Initialization Migration
-- Database: PostgreSQL (Supabase)
-- ====================================================================

-- 1. DECKS TABLE (ชุดสำรับการ์ดเมนู)
CREATE TABLE IF NOT EXISTS public.decks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(100) NOT NULL,
    deck_code VARCHAR(20) UNIQUE NOT NULL,
    description TEXT,
    is_public BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. MENUS TABLE (รายการอาหารและข้อมูลโภชนาการ)
CREATE TABLE IF NOT EXISTS public.menus (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name_th VARCHAR(100) NOT NULL,
    name_en VARCHAR(100),
    category VARCHAR(50) DEFAULT 'general',
    image_url TEXT,
    tags TEXT[] DEFAULT '{}',
    calories INT NOT NULL DEFAULT 400,
    protein_g NUMERIC(5, 1) NOT NULL DEFAULT 15.0,
    carbs_g NUMERIC(5, 1) NOT NULL DEFAULT 50.0,
    fat_g NUMERIC(5, 1) NOT NULL DEFAULT 12.0,
    sodium_mg INT NOT NULL DEFAULT 600,
    is_neutral_dish BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. DECK_MENUS JOIN TABLE (ความสัมพันธ์ระหว่างเด็คและเมนู)
CREATE TABLE IF NOT EXISTS public.deck_menus (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deck_id UUID NOT NULL REFERENCES public.decks(id) ON DELETE CASCADE,
    menu_id UUID NOT NULL REFERENCES public.menus(id) ON DELETE CASCADE,
    UNIQUE(deck_id, menu_id)
);

-- 4. ROOMS TABLE (ห้องสุ่มปัดเมนู)
CREATE TABLE IF NOT EXISTS public.rooms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    room_code VARCHAR(10) UNIQUE NOT NULL,
    host_nickname VARCHAR(50) NOT NULL,
    deck_id UUID REFERENCES public.decks(id) ON DELETE SET NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'lobby' 
        CHECK (status IN ('lobby', 'swiping', 'matched', 'finished')),
    matched_menu_id UUID REFERENCES public.menus(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 5. PARTICIPANTS TABLE (สมาชิกในห้อง)
CREATE TABLE IF NOT EXISTS public.participants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id UUID NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
    nickname VARCHAR(50) NOT NULL,
    avatar_emoji VARCHAR(10) DEFAULT '🦊',
    veto_restrictions TEXT[] DEFAULT '{}',
    is_ready BOOLEAN DEFAULT false,
    joined_at TIMESTAMPTZ DEFAULT now()
);

-- 6. SWIPES TABLE (บันทึกการปัดการ์ดของแต่ละคน)
CREATE TABLE IF NOT EXISTS public.swipes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id UUID NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
    participant_id UUID NOT NULL REFERENCES public.participants(id) ON DELETE CASCADE,
    menu_id UUID NOT NULL REFERENCES public.menus(id) ON DELETE CASCADE,
    action VARCHAR(20) NOT NULL CHECK (action IN ('pass', 'like', 'super_like')),
    score_weight INT NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(room_id, participant_id, menu_id)
);

-- 7. USERS_DAILY_LOGS TABLE (บันทึกโภชนาการประจำวัน)
CREATE TABLE IF NOT EXISTS public.users_daily_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_identifier VARCHAR(100) NOT NULL,
    log_date DATE NOT NULL DEFAULT CURRENT_DATE,
    menu_id UUID NOT NULL REFERENCES public.menus(id) ON DELETE CASCADE,
    extra_calories INT DEFAULT 0,
    total_calories INT NOT NULL,
    total_protein_g NUMERIC(5,1) NOT NULL,
    logged_at TIMESTAMPTZ DEFAULT now()
);

-- ====================================================================
-- AUTOMATED DATABASE TRIGGER (ตรวจจับ Match อัตโนมัติในระดับ Database)
-- ====================================================================
CREATE OR REPLACE FUNCTION public.fn_check_room_match()
RETURNS TRIGGER AS $$
DECLARE
    v_total_participants INT;
    v_like_count INT;
BEGIN
    -- 1. นับจำนวนสมาชิกทั้งหมดในห้องนี้
    SELECT COUNT(*) INTO v_total_participants
    FROM public.participants
    WHERE room_id = NEW.room_id;

    -- 2. นับจำนวนคนที่ปัด Like หรือ Super Like ให้กับเมนูนี้ในห้อง
    SELECT COUNT(*) INTO v_like_count
    FROM public.swipes
    WHERE room_id = NEW.room_id
      AND menu_id = NEW.menu_id
      AND action IN ('like', 'super_like');

    -- 3. หากทุกคนในห้องปัด Like เมนูนี้ตรงกัน (Unanimous Match)
    IF v_like_count >= v_total_participants AND v_total_participants > 0 THEN
        UPDATE public.rooms
        SET status = 'matched',
            matched_menu_id = NEW.menu_id,
            updated_at = now()
        WHERE id = NEW.room_id
          AND status = 'swiping';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER tr_check_room_match
AFTER INSERT ON public.swipes
FOR EACH ROW
EXECUTE FUNCTION public.fn_check_room_match();

-- ====================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ====================================================================
ALTER TABLE public.decks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menus ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.swipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users_daily_logs ENABLE ROW LEVEL SECURITY;

-- อนุญาตให้อ่านและเขียนข้อมูลสาธารณะสำหรับ Guest Onboarding
CREATE POLICY "Public Decks Read" ON public.decks FOR SELECT USING (true);
CREATE POLICY "Public Menus Read" ON public.menus FOR SELECT USING (true);
CREATE POLICY "Public Rooms Access" ON public.rooms FOR ALL USING (true);
CREATE POLICY "Public Participants Access" ON public.participants FOR ALL USING (true);
CREATE POLICY "Public Swipes Access" ON public.swipes FOR ALL USING (true);
CREATE POLICY "Public Logs Access" ON public.users_daily_logs FOR ALL USING (true);
