'use strict';
/* Cloud Function: API Agent Dewan Permata Camar.
   Dihubungkan ke https://dewancamar.com/api/agent melalui rewrite Firebase Hosting (firebase.json). */
const { onRequest } = require('firebase-functions/v2/https');
const app = require('./src/app');

exports.agentApi = onRequest(
  { region: 'asia-southeast1', memory: '512MiB', timeoutSeconds: 120, maxInstances: 3, concurrency: 20, invoker: 'public' },
  app.handle
);
