export type BackendRole =
  | "USER"
  | "ADMIN"
  | "SUPERADMIN"
  | "AUTHOR"
  | "COACH"
  | "STORE";

export type BackendUserStatus = "ACTIVE" | "SUSPENDED" | "DELETED";

/** Patch into lib/types/api.ts — RegisterDto / LoginDto already have googleIdToken */

export type LoginDto = {
  email?: string;
  password?: string;
  /** ID token گوگل؛ به‌جای email و password */
  googleIdToken?: string;
};

export type RegisterDto = {
  name?: string;
  email?: string;
  phone?: string;
  password?: string;
  /** ID token گوگل؛ به‌جای name / email / password */
  googleIdToken?: string;
  /**
   * کد دعوت (اختیاری) — در swagger فعلی RegisterDto نیست؛
   * اگر ValidationPipe whitelist سخت باشد بک‌اند باید فیلد را به DTO اضافه کند.
   * مدل User در Prisma: referralCode / referredBy (عمومی برای همه کاربران، نه فقط مربی).
   */
  referralCode?: string;
};

export type AuthEntities = {
  id: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  googleId?: string | null;
  role: BackendRole;
  status?: BackendUserStatus;
  /** اشکال رایج توکن */
  accessToken?: string;
  token?: string;
  access_token?: string;
  refreshToken?: string;
  /** گاهی کل پاسخ داخل data است */
  data?: AuthEntities;
  user?: AuthEntities;
};

export type ActivityLevelBackend =
  | "SEDENTARY"
  | "LIGHT"
  | "MODERATE"
  | "ACTIVE"
  | "VERY_ACTIVE";

export type ExperienceLevelBackend = "BEGINNER" | "INTERMEDIATE" | "ADVANCED";

export type GenderBackend = "MALE" | "FEMALE" | "OTHER";

export type TrainingLocationBackend = "HOME" | "GYM" | "BOTH";

export type ProfileDto = {
  id?: string;
  userId?: string;
  avatar?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  heightCm?: number | null;
  currentWeightKg?: number | null;
  targetWeightKg?: number | null;
  activityLevel?: ActivityLevelBackend | null;
  experienceLevel?: ExperienceLevelBackend | null;
  gender?: GenderBackend | null;
  trainingLocation?: TrainingLocationBackend | null;
  /** تاریخ تولد یا سن به‌صورت string از بک‌اند */
  age?: string | null;
  trainingDaysPerWeek?: number | null;
  availableEquipment?: string[] | null;
  injuries?: string | null;
  medicalConditions?: string | null;
  allergies?: string[] | null;
  dietaryRestrictions?: string[] | null;
  /** اگر بک‌اند بعداً اضافه کند */
  onboardingCompleted?: boolean | null;
  goal?: string | null;
  [key: string]: unknown;
};

export type UserProfileResponseDto = {
  id: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  role: BackendRole;
  status: BackendUserStatus;
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
  createdAt: string;
  profile?: ProfileDto | null;
};

export type UpdateProfileDto = {
  avatar?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  heightCm?: number | null;
  currentWeightKg?: number | null;
  targetWeightKg?: number | null;
  activityLevel?: ActivityLevelBackend | null;
  experienceLevel?: ExperienceLevelBackend | null;
  gender?: GenderBackend | null;
  trainingLocation?: TrainingLocationBackend | null;
  age?: string | null;
  trainingDaysPerWeek?: number | null;
  availableEquipment?: string[] | null;
  injuries?: string | null;
  medicalConditions?: string | null;
  allergies?: string[] | null;
  dietaryRestrictions?: string[] | null;
  trainingGoalId?: string | null;
};

export type ApiErrorBody = {
  message?: string | string[];
  statusCode?: number;
  error?: string;
};
