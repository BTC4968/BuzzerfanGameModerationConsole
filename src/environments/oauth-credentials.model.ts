export interface MetaCredentials {
  appId: string;
  appSecret: string;
}

export interface OAuth2Credentials {
  clientId: string;
  clientSecret: string;
}

export interface OAuthPlatformCredentials {
  facebook: MetaCredentials;
  instagram: MetaCredentials;
  linkedin: OAuth2Credentials;
  reddit: OAuth2Credentials;
}
