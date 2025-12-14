// src/config/oauth.ts
import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { Strategy as GitHubStrategy } from "passport-github2";
import { config } from "./env";

// Google OAuth Strategy
if (config.oauth.google.clientId && config.oauth.google.clientSecret) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: config.oauth.google.clientId,
        clientSecret: config.oauth.google.clientSecret,
        callbackURL: `${config.app.url}/api/auth/oauth/google/callback`,
        scope: ["profile", "email"],
      },
      (accessToken, refreshToken, profile, done) => {
        const oauthProfile = {
          provider: "google",
          providerId: profile.id,
          email: profile.emails?.[0]?.value || "",
          name: profile.displayName,
          username: profile.emails?.[0]?.value.split("@")[0],
          avatar: profile.photos?.[0]?.value,
          accessToken,
          refreshToken,
        };
        return done(null, oauthProfile);
      },
    ),
  );
}

// GitHub OAuth Strategy
if (config.oauth.github.clientId && config.oauth.github.clientSecret) {
  passport.use(
    new GitHubStrategy(
      {
        clientID: config.oauth.github.clientId,
        clientSecret: config.oauth.github.clientSecret,
        callbackURL: `${config.app.url}/api/auth/oauth/github/callback`,
        scope: ["user:email"],
      },
      (accessToken: string, refreshToken: string, profile: any, done: any) => {
        const oauthProfile = {
          provider: "github",
          providerId: profile.id,
          email: profile.emails?.[0]?.value || "",
          name: profile.displayName || profile.username,
          username: profile.username,
          avatar: profile.photos?.[0]?.value,
          accessToken,
          refreshToken,
        };
        return done(null, oauthProfile);
      },
    ),
  );
}

// Serialize/Deserialize user for session
passport.serializeUser((user: any, done) => {
  done(null, user);
});

passport.deserializeUser((user: any, done) => {
  done(null, user);
});

export default passport;
