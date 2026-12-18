type CaptchaAction = 'register' | 'email-code';

interface CaptchaWidget {
  getToken(action: CaptchaAction): Promise<string>;
}

declare global {
  interface Window {
    RealHelpCaptcha?: CaptchaWidget;
  }
}

const WIDGET_URL = (import.meta.env.VITE_CAPTCHA_WIDGET_URL as string | undefined) || '/captcha/widget.js';

let widgetLoading: Promise<void> | null = null;

/**
 * Ленивая загрузка виджета капчи с API. Скрипт самодостаточный и
 * раздаётся с того же origin через reverse-proxy (в dev — Vite-прокси).
 */
export function loadCaptchaWidget(): Promise<void> {
  if (window.RealHelpCaptcha) {
    return Promise.resolve();
  }
  if (!widgetLoading) {
    widgetLoading = new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = WIDGET_URL;
      script.async = true;
      script.onload = () => {
        if (window.RealHelpCaptcha) {
          resolve();
        } else {
          widgetLoading = null;
          reject(new Error('Виджет капчи не инициализировался'));
        }
      };
      script.onerror = () => {
        widgetLoading = null;
        reject(new Error('Не удалось загрузить виджет капчи'));
      };
      document.head.append(script);
    });
  }
  return widgetLoading;
}

export async function getCaptchaToken(action: CaptchaAction = 'email-code'): Promise<string> {
  await loadCaptchaWidget();
  if (!window.RealHelpCaptcha) {
    throw new Error('Виджет капчи недоступен');
  }
  return window.RealHelpCaptcha.getToken(action);
}
