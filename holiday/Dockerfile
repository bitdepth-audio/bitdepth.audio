FROM node:24-alpine
WORKDIR /app
COPY radio.mjs festival-room.mjs voice-server.mjs box-submissions.mjs passes.mjs items.mjs state-store.mjs ./
ENV HOST=0.0.0.0
CMD ["node", "voice-server.mjs"]
