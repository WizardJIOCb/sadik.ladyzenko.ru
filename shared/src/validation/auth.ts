import { z } from 'zod';

export const signupSchema = z.object({
  email: z.string().email('Некорректный email').max(255),
  password: z.string().min(6, 'Минимум 6 символов').max(128),
  name: z.string().min(1, 'Имя обязательно').max(100),
});

export const loginSchema = z.object({
  email: z.string().email('Некорректный email'),
  password: z.string().min(1, 'Пароль обязателен'),
});

export const setPasswordSchema = z.object({
  password: z.string().min(6, 'Минимум 6 символов').max(128),
});

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type SetPasswordInput = z.infer<typeof setPasswordSchema>;
