import { Alert as NativeAlert, AlertButton, Platform } from 'react-native';
import { translateText } from '@/lib/language';

export function showAlert(title: string, message?: string, buttons?: AlertButton[]): void {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const copy = [translateText(title), message ? translateText(message) : ''].filter(Boolean).join('\n\n');
    const action = buttons?.find((button) => button.style !== 'cancel');
    const cancel = buttons?.find((button) => button.style === 'cancel');
    if (action && buttons && buttons.length > 1) {
      if (window.confirm(copy)) action.onPress?.();
      else cancel?.onPress?.();
    } else {
      window.alert(copy);
      action?.onPress?.();
    }
    return;
  }
  NativeAlert.alert(
    translateText(title),
    message ? translateText(message) : undefined,
    buttons?.map((button) => ({ ...button, text: button.text ? translateText(button.text) : button.text }))
  );
}

export function confirmInBrowser(message: string): boolean {
  return typeof window !== 'undefined' && window.confirm(translateText(message));
}
