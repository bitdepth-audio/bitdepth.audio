FROM node:24-alpine
WORKDIR /app
COPY voice-server.mjs box-submissions.mjs passes.mjs state-store.mjs identity.mjs ./
ENV HOST=0.0.0.0
CMD ["node", "voice-server.mjs"]
