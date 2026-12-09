import { TonConnectUI, THEME, toUserFriendlyAddress } from '@tonconnect/ui';

const ui = new TonConnectUI({
  manifestUrl: new URL('tonconnect-manifest.json', location.href).href,
  language: 'ru',
  uiPreferences: {
    theme: THEME.DARK,
    colorsSet: { [THEME.DARK]: { accent: '#e4233f', connectButton: { background: '#e4233f' }, background: { primary: '#12121a', secondary: '#1b1b26' } } },
  },
});
ui.onStatusChange(w => window.krWallet(w ? toUserFriendlyAddress(w.account.address, w.account.chain === '-3') : null));

window.krTon = {
  async connect(kind) {
    await ui.connectionRestored;
    if (ui.connected) return;
    if (kind === 'tonkeeper') await ui.openSingleWalletModal('tonkeeper');
    else await ui.openModal();
  },
  disconnect: () => ui.disconnect(),
};
