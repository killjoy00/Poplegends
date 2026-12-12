// Keep the offline copy identical to PRIVACY.md.
export const policy = `# Pop Legends privacy policy

Effective December 11, 2026.

Pop Legends is an offline-first game. The initial iOS and Android releases do not require a game account, display advertising, enable in-app purchases, or include analytics or tracking SDKs. Gameplay progress, scores, preferences, unlocked content and run history are stored locally on your device. The developer does not receive your gameplay data during ordinary offline play.

## Optional save transfer

You may export or import an encrypted backup file. If you explicitly configure a compatible save server and choose to upload or restore, the app communicates with that server. It encrypts the save on your device using Web Crypto (AES-GCM) before transmission. The transfer uses HTTPS for remote servers; the code also supports a local development endpoint on localhost. The request includes a recovery-code-derived save identifier, encrypted backup data and a revision number when uploading. The chosen server may receive ordinary connection information such as your IP address. Pop Legends does not provide a default developer-operated sync endpoint. The server operator's privacy and retention practices apply.

Your recovery code and save-transfer preferences are stored locally when you configure them. Keep your recovery code private; losing it can prevent recovery.

## Retention and deletion

You can remove locally stored game data by clearing the application's data or deleting the app, subject to any device backup settings. Exported backup files and data held by a server you choose must be deleted separately. The developer cannot access or remove data from a server you independently configure. Apple and Google handle their own app store downloads under their respective privacy policies.

If you contact support, the information you provide is used to respond to your request. Do not post personal information, recovery codes or private save data in public issue reports.

Support and privacy requests: [Pop Legends support](https://github.com/killjoy00/Poplegends/issues).`;
