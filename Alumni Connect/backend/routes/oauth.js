const express = require('express');
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { users } = require('../utils/db');

const router = express.Router();
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

// ================= GOOGLE STRATEGY (UNCHANGED) =================
passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: 'http://localhost:5000/api/oauth/google/callback',
    },
    (accessToken, refreshToken, profile, done) => {
      const email = profile.emails[0].value;
      let user = users.find((u) => u.email === email);

      if (!user) {
        user = {
          id: users.length + 1,
          name: profile.displayName,
          email,
          password: null,
          role: 'student',
          oauthProvider: 'google',
          oauthId: profile.id,
          profilePicture: profile.photos[0]?.value,
          points: 0,
          createdAt: new Date().toISOString(),
        };
        users.push(user);
      }

      return done(null, user);
    }
  )
);

// ================= SERIALIZE =================
passport.serializeUser((user, done) => {
  done(null, user.id);
});

passport.deserializeUser((id, done) => {
  const user = users.find((u) => u.id === id);
  done(null, user);
});

// ================= GOOGLE ROUTES =================
router.get('/google', passport.authenticate('google', { scope: ['profile', 'email'] }));

router.get(
  '/google/callback',
  passport.authenticate('google', { failureRedirect: '/login' }),
  (req, res) => {
    const token = jwt.sign(
      { id: req.user.id, role: req.user.role, email: req.user.email },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: '7d' }
    );

    res.redirect(
      `${FRONTEND_URL}/login?token=${token}&role=${req.user.role}&user=${encodeURIComponent(
        req.user.name
      )}&userId=${req.user.id}`
    );
  }
);

// ================= LINKEDIN ROUTES =================
router.get('/linkedin', (req, res) => {
  try {
    const clientId = process.env.LINKEDIN_CLIENT_ID;
    const callbackUrl = process.env.LINKEDIN_CALLBACK_URL || 'http://localhost:5000/api/oauth/linkedin/callback';
    if (!clientId) {
      return res.redirect(`${FRONTEND_URL}/login?error=auth_error`);
    }

    const state = crypto.randomBytes(16).toString('hex');
    req.session.linkedin_oauth_state = state;

    const params = new URLSearchParams({
      response_type: 'code',
      client_id: clientId,
      redirect_uri: callbackUrl,
      state,
      scope: 'openid profile email',
    });

    return res.redirect(`https://www.linkedin.com/oauth/v2/authorization?${params.toString()}`);
  } catch (error) {
    console.error('LinkedIn auth start error:', error);
    return res.redirect(`${FRONTEND_URL}/login?error=auth_error`);
  }
});

router.get(
  '/linkedin/callback',
  async (req, res) => {
    try {
      if (req.query.error) {
        const reason = String(req.query.error_description || req.query.error || '');
        console.error('LinkedIn callback rejected:', reason);
        return res.redirect(`${FRONTEND_URL}/login?error=auth_error`);
      }

      const expectedState = req.session.linkedin_oauth_state;
      if (!expectedState || req.query.state !== expectedState) {
        console.error('LinkedIn state mismatch');
        return res.redirect(`${FRONTEND_URL}/login?error=auth_error`);
      }
      delete req.session.linkedin_oauth_state;

      const code = String(req.query.code || '');
      if (!code) {
        return res.redirect(`${FRONTEND_URL}/login?error=auth_error`);
      }

      const clientId = process.env.LINKEDIN_CLIENT_ID;
      const clientSecret = process.env.LINKEDIN_CLIENT_SECRET;
      const callbackUrl = process.env.LINKEDIN_CALLBACK_URL || 'http://localhost:5000/api/oauth/linkedin/callback';

      const tokenParams = new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: callbackUrl,
        client_id: clientId || '',
        client_secret: clientSecret || '',
      });

      const tokenResponse = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: tokenParams.toString(),
      });
      const tokenData = await tokenResponse.json();
      if (!tokenResponse.ok || !tokenData.access_token) {
        console.error('LinkedIn token exchange failed:', tokenData);
        return res.redirect(`${FRONTEND_URL}/login?error=auth_error`);
      }

      const userInfoResponse = await fetch('https://api.linkedin.com/v2/userinfo', {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
        },
      });
      const userInfo = await userInfoResponse.json();
      if (!userInfoResponse.ok) {
        console.error('LinkedIn userinfo failed:', userInfo);
        return res.redirect(`${FRONTEND_URL}/login?error=no_user`);
      }

      const email = String(userInfo.email || `${userInfo.sub || Date.now()}@linkedin.com`).trim().toLowerCase();
      const name = String(userInfo.name || userInfo.given_name || 'LinkedIn User').trim();
      const oauthId = String(userInfo.sub || email);

      let user = users.find((u) => String(u.email || '').toLowerCase() === email);
      if (!user) {
        user = {
          id: users.length + 1,
          name,
          email,
          password: null,
          role: 'student',
          oauthProvider: 'linkedin',
          oauthId,
          profilePicture: userInfo.picture || null,
          points: 0,
          createdAt: new Date().toISOString(),
        };
        users.push(user);
      }

      const token = jwt.sign(
        { id: user.id, role: user.role, email: user.email },
        process.env.JWT_SECRET || 'secret',
        { expiresIn: '7d' }
      );

      return res.redirect(
        `${FRONTEND_URL}/login?token=${token}&role=${user.role}&user=${encodeURIComponent(
          user.name
        )}&userId=${user.id}`
      );
    } catch (err) {
      console.error('LinkedIn callback error:', err);
      return res.redirect(`${FRONTEND_URL}/login?error=auth_error`);
    }
  }
);

module.exports = router;