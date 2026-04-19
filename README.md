# Test App

A simple Bitrix24 demo application built for the VibeCode publish flow.

- Shows user profile information.
- Displays counts of tasks, leads, deals, companies, and contacts.
- Designed to run on a VibeCode Black Hole server (Node.js 20).

## Development

```
npm install
npm test
npm start
```

## Deployment

**Важная заметка:** репозиторий приватный, поэтому обычный `source.url`‑доступ к архиву не работает. Чтобы задеплоить приложение, необходимо либо:
- опубликовать tar‑архив в публичном месте (GitHub Release, S3, Google Drive shared‑link и т.д.) и указать полученный URL в поле `source.url`;
- либо загрузить архив через эндпоинт `/infra/servers/<SERVER_ID>/upload` (multipart `-F "path=…" -F "file=@…"`), после чего использовать полученный `sourceId` в запросе Deploy.

После успешного деплоя будет доступен URL вида `https://app-<id>.vibecode.bitrix24.tech`.

Use the VibeCode Deploy API with the provided `VIBE_API_KEY`.

Use the VibeCode Deploy API with the provided `VIBE_API_KEY`.
