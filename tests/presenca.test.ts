import { test } from "node:test";
import assert from "node:assert/strict";
import { LIMITE_PRESENCA_MS, pedidoDaApp, presencaRecente } from "../src/lib/presenca.ts";
import { cookieDeSessao } from "../src/lib/supabase/cookies-sessao.ts";

test("pedido da app instalada: abriu em ?origem=app ou tem a marca da app", () => {
  assert.equal(pedidoDaApp("app", undefined), true);
  assert.equal(pedidoDaApp(null, "1"), true);
  assert.equal(pedidoDaApp(null, undefined), false); // site no browser
  assert.equal(pedidoDaApp("outra", "0"), false);
});

test("presença recente só dentro do limite", () => {
  const agora = 1_000_000_000;
  assert.equal(presencaRecente(String(agora - 1000), agora), true);
  assert.equal(presencaRecente(String(agora - LIMITE_PRESENCA_MS - 1), agora), false);
  assert.equal(presencaRecente(undefined, agora), false);
});

test("cookies de login: de sessão no site, com validade na app", () => {
  const opcoes = { path: "/", maxAge: 400 * 24 * 3600, expires: new Date(0) };
  assert.deepEqual(cookieDeSessao(opcoes), { path: "/" });
  assert.deepEqual(cookieDeSessao(opcoes, true), opcoes);
  // Cookie a apagar (terminar sessão) fica como está nos dois casos.
  assert.deepEqual(cookieDeSessao({ path: "/", maxAge: 0 }), { path: "/", maxAge: 0 });
});
