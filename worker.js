const SESSION_DAYS = 30;
const PASSWORD_ITERATIONS = 100000;
const encoder = new TextEncoder();

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers }
  });
}

function base64url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64url(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(normalized);
  return Uint8Array.from(binary, char => char.charCodeAt(0));
}

async function sha256(value) {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
  return base64url(new Uint8Array(digest));
}

async function hashPassword(password, salt = crypto.getRandomValues(new Uint8Array(16))) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: PASSWORD_ITERATIONS },
    key,
    256
  );
  return `pbkdf2_sha256$${PASSWORD_ITERATIONS}$${base64url(salt)}$${base64url(new Uint8Array(bits))}`;
}

async function verifyPassword(password, stored) {
  try {
    const [algorithm, iterationsText, saltText, expected] = stored.split("$");
    if (algorithm !== "pbkdf2_sha256") return false;
    const iterations = Number(iterationsText);
    if (!Number.isInteger(iterations) || iterations < 100000 || iterations > 1000000) return false;
    const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits(
      { name: "PBKDF2", hash: "SHA-256", salt: fromBase64url(saltText), iterations },
      key,
      256
    );
    return constantTimeEqual(base64url(new Uint8Array(bits)), expected);
  } catch {
    return false;
  }
}

function constantTimeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
}

function getCookie(request, name) {
  const cookies = request.headers.get("Cookie") || "";
  const entry = cookies.split(";").map(part => part.trim()).find(part => part.startsWith(name + "="));
  return entry ? entry.slice(name.length + 1) : null;
}

function sessionCookie(token) {
  return `nf_session=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}`;
}

async function createSession(env, userId) {
  const token = base64url(crypto.getRandomValues(new Uint8Array(32)));
  const tokenHash = await sha256(token);
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400000).toISOString();
  await env.DB.prepare(
    "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)"
  ).bind(tokenHash, userId, expiresAt).run();
  return token;
}

async function getSessionUser(request, env) {
  const token = getCookie(request, "nf_session");
  if (!token || token.length > 100) return null;
  const tokenHash = await sha256(token);
  const row = await env.DB.prepare(
    "SELECT users.id, users.email, users.nickname, users.email_verified_at, users.created_at " +
    "FROM sessions JOIN users ON users.id = sessions.user_id " +
    "WHERE sessions.token_hash = ? AND sessions.expires_at > ?"
  ).bind(tokenHash, new Date().toISOString()).first();
  return row || null;
}

async function readJson(request) {
  const length = Number(request.headers.get("Content-Length") || 0);
  if (length > 10000) return null;
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/health" && request.method === "GET") {
      try {
        await env.DB.prepare("SELECT 1 AS ok").first();
        return json({ ok: true, database: "connected" });
      } catch {
        return json({ ok: false, error: "Database connection failed" }, 503);
      }
    }

    if (url.pathname === "/api/register" && request.method === "POST") {
      const body = await readJson(request);
      if (!body || typeof body.email !== "string" || typeof body.password !== "string") {
        return json({ error: "Укажи корректную почту и пароль." }, 400);
      }
      const email = body.email.trim().toLowerCase();
      const password = body.password;
      const nickname = typeof body.nickname === "string" ? body.nickname.trim() : "";
      if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return json({ error: "Проверь адрес электронной почты." }, 400);
      }
      if (password.length < 10 || password.length > 128) {
        return json({ error: "Пароль должен содержать от 10 до 128 символов." }, 400);
      }
      if (nickname && !/^[A-Za-z0-9_]{3,16}$/.test(nickname)) {
        return json({ error: "Никнейм: 3–16 латинских букв, цифр или знаков _." }, 400);
      }

      try {
        const id = crypto.randomUUID();
        const passwordHash = await hashPassword(password);
        await env.DB.prepare(
          "INSERT INTO users (id, email, password_hash, nickname) VALUES (?, ?, ?, ?)"
        ).bind(id, email, passwordHash, nickname || null).run();

        const token = await createSession(env, id);
        const user = { id, email, nickname: nickname || null, emailVerified: false };
        return json({ ok: true, user, message: "Аккаунт создан. Подтверждение почты подключим отдельным шагом." }, 201, {
          "Set-Cookie": sessionCookie(token)
        });
      } catch (error) {
        const errorName = error && typeof error.name === "string" ? error.name : "UnknownError";
        const errorMessage = error && typeof error.message === "string" ? error.message : String(error);
        console.error("NIGHTFORGE_REGISTER_ERROR", errorName, errorMessage);
        if (String(error).toLowerCase().includes("unique")) {
          return json({ error: "Аккаунт с такой почтой уже существует." }, 409);
        }
        return json({ error: "Не удалось создать аккаунт. Попробуй позже." }, 500);
      }
    }

    if (url.pathname === "/api/login" && request.method === "POST") {
      const body = await readJson(request);
      if (!body || typeof body.email !== "string" || typeof body.password !== "string" ||
          body.email.length > 254 || body.password.length > 128) {
        return json({ error: "Неверная почта или пароль." }, 400);
      }
      const email = body.email.trim().toLowerCase();
      const user = await env.DB.prepare(
        "SELECT id, email, password_hash, nickname, email_verified_at FROM users WHERE email = ?"
      ).bind(email).first();

      const valid = user ? await verifyPassword(body.password, user.password_hash) : false;
      if (!valid) return json({ error: "Неверная почта или пароль." }, 401);

      const token = await createSession(env, user.id);
      return json({
        ok: true,
        user: { id: user.id, email: user.email, nickname: user.nickname, emailVerified: Boolean(user.email_verified_at) }
      }, 200, { "Set-Cookie": sessionCookie(token) });
    }

    if (url.pathname === "/api/profile" && request.method === "PATCH") {
      try {
        const user = await getSessionUser(request, env);
        if (!user) return json({ error: "Сначала войди в аккаунт." }, 401);
        const body = await readJson(request);
        const nickname = body && typeof body.nickname === "string" ? body.nickname.trim() : "";
        if (!/^[A-Za-z0-9_]{3,16}$/.test(nickname)) {
          return json({ error: "Никнейм: 3–16 латинских букв, цифр или знаков _." }, 400);
        }
        await env.DB.prepare(
          "UPDATE users SET nickname = ?, updated_at = ? WHERE id = ?"
        ).bind(nickname, new Date().toISOString(), user.id).run();
        return json({ ok: true, nickname });
      } catch {
        return json({ error: "Не удалось сохранить профиль." }, 500);
      }
    }


    if (url.pathname === "/api/password" && request.method === "POST") {
      try {
        const user = await getSessionUser(request, env);
        if (!user) return json({ error: "Сначала войди в аккаунт." }, 401);
        const body = await readJson(request);
        if (!body || typeof body.currentPassword !== "string" || typeof body.newPassword !== "string") {
          return json({ error: "Заполни оба поля пароля." }, 400);
        }
        if (body.newPassword.length < 10 || body.newPassword.length > 128) {
          return json({ error: "Новый пароль должен содержать от 10 до 128 символов." }, 400);
        }
        const record = await env.DB.prepare("SELECT password_hash FROM users WHERE id = ?").bind(user.id).first();
        if (!record || !(await verifyPassword(body.currentPassword, record.password_hash))) {
          return json({ error: "Текущий пароль указан неверно." }, 401);
        }
        const passwordHash = await hashPassword(body.newPassword);
        await env.DB.prepare("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?")
          .bind(passwordHash, new Date().toISOString(), user.id).run();
        return json({ ok: true, message: "Пароль успешно изменён." });
      } catch (error) {
        console.error("NIGHTFORGE_PASSWORD_CHANGE_ERROR", error && error.message ? error.message : String(error));
        return json({ error: "Не удалось изменить пароль. Попробуй позже." }, 500);
      }
    }

    if (url.pathname === "/api/me" && request.method === "GET") {
      try {
        const user = await getSessionUser(request, env);
        if (!user) return json({ authenticated: false }, 401);
        return json({
          authenticated: true,
          user: {
            id: user.id,
            email: user.email,
            nickname: user.nickname,
            emailVerified: Boolean(user.email_verified_at),
            createdAt: user.created_at
          }
        });
      } catch {
        return json({ error: "Не удалось проверить сессию." }, 500);
      }
    }

    if (url.pathname === "/api/logout" && request.method === "POST") {
      const token = getCookie(request, "nf_session");
      if (token && token.length <= 100) {
        const tokenHash = await sha256(token);
        await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(tokenHash).run();
      }
      return json({ ok: true }, 200, {
        "Set-Cookie": "nf_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0"
      });
    }

    if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
      return json({ error: "API endpoint not found" }, 404);
    }

    return env.ASSETS.fetch(request);
  }
};
