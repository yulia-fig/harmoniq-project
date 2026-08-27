import * as Yup from "yup";

export const NAME_REGEXP = /^[A-Za-zА-Яа-яЁёІіЇїЄєҐґ'\s-]+$/;
export const EMAIL_REGEXP =
  /^(?!\.)(?!.*\.\.)([A-Za-z0-9_'+\-\.]*)[A-Za-z0-9_+-]@([A-Za-z0-9][A-Za-z0-9\-]*\.)+[A-Za-z]{2,}$/;
export const PASSWORD_REGEXP = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]+$/;

// Do not call String#trim directly from validation transforms. Forms can be
// hydrated from old/corrupt localStorage data, where a field may be missing.
const safeTrim = (value: unknown): unknown =>
  typeof value === "string" ? value.trim() : value;

export const registerSchema = Yup.object({
  name: Yup.string()
    .transform((value) => safeTrim(value) as string | undefined)
    .required("Name is required")
    .min(2, "Name must be at least 2 characters")
    .max(32, "Name must be at most 32 characters")
    .matches(NAME_REGEXP, "Name must not contain numbers or special characters"),

  email: Yup.string()
    .transform((value) => safeTrim(value) as string | undefined)
    .required("Email is required")
    .max(64, "Email must be at most 64 characters")
    .matches(EMAIL_REGEXP, "Invalid email format"),

  password: Yup.string()
    .required("Password is required")
    .min(8, "Password must be at least 8 characters")
    .max(64, "Password must be at most 64 characters")
    .matches(
      PASSWORD_REGEXP,
      "Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character (@$!%*?&)",
    ),

  confirmPassword: Yup.string()
    .required("Please repeat your password")
    .oneOf([Yup.ref("password")], "Passwords must match"),
});
