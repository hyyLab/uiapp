export type AppEnvironment = 'development' | 'testing' | 'production';

export interface AppConfig {
  environment: AppEnvironment;
  startUrl: string;
  allowedHosts: string[];
}
