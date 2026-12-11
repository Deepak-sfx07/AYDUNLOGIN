// AYDUN + Supabase Auth. No localStorage or sessionStorage is used.
"use strict";

// 1) Replace these two https://lymjucikfipipkrtyxnq.supabase.co/rest/v1/ values with your Supabase Project URL and anon/publishable key.
const SUPABASE_URL = "https://lymjucikfipipkrtyxnq.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_oWYHZWEO_B-lF4mqRJ0XJg_gLYMJUG_";

// persistSession:false keeps the auth session in memory only.
// Do not put a service_role key in this frontend file.
if (!window.supabase?.createClient) {
  alert("Supabase library did not load. Check your internet connection.");
  throw new Error("Supabase JS library unavailable");
}
if (SUPABASE_URL.startsWith("YOUR_") || SUPABASE_ANON_KEY.startsWith("YOUR_")) {
  console.warn("Configure SUPABASE_URL and SUPABASE_ANON_KEY in script.js.");
}
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});

const $ = (selector) => document.querySelector(selector);
let toastTimer;

function showToast(message, type = "success") {
  const toast = $("#toast");
  toast.textContent = message;
  toast.className = `toast show ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.className = "toast"; }, 4000);
}
function showSection(sectionId) {
  document.querySelectorAll(".auth-card").forEach(card => card.classList.remove("active"));
  $("#welcomeSection").style.display = "none";
  if (sectionId === "welcomeSection") $("#welcomeSection").style.display = "block";
  else document.getElementById(sectionId)?.classList.add("active");
}
function clearErrors() {
  document.querySelectorAll(".error").forEach(el => el.textContent = "");
  document.querySelectorAll("input").forEach(el => el.style.borderColor = "");
}
function showError(inputId, errorId, message) {
  const input = document.getElementById(inputId);
  const error = document.getElementById(errorId);
  if (input) input.style.borderColor = "#ff6b81";
  if (error) error.textContent = message;
}
function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
function validatePassword(password) {
  return password.length >= 8 &&
    /[a-z]/.test(password) &&
    /[A-Z]/.test(password) &&
    /[0-9]/.test(password) &&
    /[^A-Za-z0-9]/.test(password);
}
function setLoading(button, loading, label) {
  button.disabled = loading;
  button.textContent = loading ? "Please wait..." : label;
}
function getFriendlyError(error) {
  const message = error?.message || "Something went wrong. Please try again.";
  if (/invalid login credentials/i.test(message)) return "Incorrect email or password.";
  if (/email not confirmed/i.test(message)) return "Please verify your email before signing in.";
  if (/user already registered/i.test(message)) return "This email is already registered. Please sign in.";
  if (/password should be at least/i.test(message)) return "Password does not meet the minimum length requirement.";
  return message;
}

document.querySelectorAll("[data-show]").forEach(button => {
  button.addEventListener("click", () => {
    clearErrors();
    showSection(button.dataset.show);
  });
});
document.querySelectorAll(".show-password").forEach(button => {
  button.addEventListener("click", () => {
    const input = document.getElementById(button.dataset.target);
    if (!input) return;
    const reveal = input.type === "password";
    input.type = reveal ? "text" : "password";
    button.textContent = reveal ? "Hide" : "Show";
  });
});
document.querySelectorAll("input").forEach(input => {
  input.addEventListener("input", () => { input.style.borderColor = ""; });
});

// Password strength meter
$("#registerPassword").addEventListener("input", event => {
  const password = event.target.value;
  let score = 0;
  if (password.length >= 8) score++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  const levels = [
    { width: "0%", color: "transparent", label: "Password strength" },
    { width: "25%", color: "#ff6b81", label: "Weak password" },
    { width: "50%", color: "#fbbf24", label: "Medium password" },
    { width: "75%", color: "#38bdf8", label: "Good password" },
    { width: "100%", color: "#35d39a", label: "Strong password" }
  ];
  $("#strengthFill").style.width = levels[score].width;
  $("#strengthFill").style.background = levels[score].color;
  $("#strengthText").textContent = levels[score].label;
});

// Registration: Supabase Auth creates the user; SQL trigger creates the profile row.
$("#registerForm").addEventListener("submit", async event => {
  event.preventDefault();
  clearErrors();
  const name = $("#fullName").value.trim();
  const email = $("#registerEmail").value.trim().toLowerCase();
  const password = $("#registerPassword").value;
  const confirm = $("#confirmPassword").value;
  const terms = $("#terms").checked;
  let valid = true;

  if (name.length < 2) {
    showError("fullName", "nameError", "Please enter your full name.");
    valid = false;
  }
  if (!email) {
    showError("registerEmail", "registerEmailError", "Email is required.");
    valid = false;
  } else if (!validateEmail(email)) {
    showError("registerEmail", "registerEmailError", "Enter a valid email address.");
    valid = false;
  }
  if (!password) {
    showError("registerPassword", "registerPasswordError", "Password is required.");
    valid = false;
  } else if (!validatePassword(password)) {
    showError("registerPassword", "registerPasswordError", "Use 8+ characters with uppercase, lowercase, number and special character.");
    valid = false;
  }
  if (!confirm) {
    showError("confirmPassword", "confirmPasswordError", "Please confirm your password.");
    valid = false;
  } else if (password !== confirm) {
    showError("confirmPassword", "confirmPasswordError", "Passwords do not match.");
    valid = false;
  }
  if (!terms) {
    $("#termsError").textContent = "Please accept the Terms and Conditions.";
    valid = false;
  }
  if (!valid) return showToast("Please correct the highlighted fields.", "error");

  const button = $("#registerSubmit");
  setLoading(button, true, "Create Account");
  try {
    const { data, error } = await supabaseClient.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name },
        emailRedirectTo: window.location.origin + window.location.pathname + "?verified=1"
      }
    });
    if (error) throw error;

    // Check whether this email already has an account
    if (
      data.user &&
      Array.isArray(data.user.identities) &&
      data.user.identities.length === 0
    ) {
      showSection("loginSection");
      showToast(
        "This email is already registered. Please log in instead.",
        "error"
      );
      return;
    }

    $("#registerForm").reset();
    $("#strengthFill").style.width = "0%";
    $("#strengthText").textContent = "Password strength";

    if (data.session) {
      await loadProfileAndWelcome(data.user);
      showToast("Account created successfully!");
    } else {
      showSection("loginSection");
      showToast("Registration received. Check your email to verify your account.");
    }
  } catch (error) {
    showToast(getFriendlyError(error), "error");
  } finally {
    setLoading(button, false, "Create Account");
  }
});

// Login
$("#loginForm").addEventListener("submit", async event => {
  event.preventDefault();
  clearErrors();
  const email = $("#loginEmail").value.trim().toLowerCase();
  const password = $("#loginPassword").value;
  let valid = true;
  if (!email || !validateEmail(email)) {
    showError("loginEmail", "loginEmailError", email ? "Enter a valid email address." : "Email address is required.");
    valid = false;
  }
  if (!password) {
    showError("loginPassword", "loginPasswordError", "Password is required.");
    valid = false;
  }
  if (!valid) return showToast("Please correct the highlighted fields.", "error");

  const button = $("#loginSubmit");
  setLoading(button, true, "Sign In");
  try {
    const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
    if (error) throw error;
    await loadProfileAndWelcome(data.user);
    $("#loginForm").reset();
    showToast("Login successful. Welcome to AYDUN!");
  } catch (error) {
    showToast(getFriendlyError(error), "error");
  } finally {
    setLoading(button, false, "Sign In");
  }
});

// Password reset email
$("#forgotForm").addEventListener("submit", async event => {
  event.preventDefault();
  clearErrors();
  const email = $("#forgotEmail").value.trim().toLowerCase();
  if (!email || !validateEmail(email)) {
    showError("forgotEmail", "forgotEmailError", email ? "Enter a valid email address." : "Email address is required.");
    return;
  }
  const button = $("#forgotSubmit");
  setLoading(button, true, "Send Reset Link");
  try {
    const redirectTo = window.location.origin + window.location.pathname;
    const { error } = await supabaseClient.auth.resetPasswordForEmail(email, { redirectTo });
    if (error) throw error;
    $("#forgotForm").reset();
    showToast("If an account exists for that email, a password-reset link has been sent.");
  } catch (error) {
    showToast(getFriendlyError(error), "error");
  } finally {
    setLoading(button, false, "Send Reset Link");
  }
});

// Supabase redirects the user back with a recovery event; show the update form.
$("#updatePasswordForm").addEventListener("submit", async event => {
  event.preventDefault();
  clearErrors();
  const password = $("#newPassword").value;
  const confirm = $("#newPasswordConfirm").value;
  if (!validatePassword(password)) {
    showError("newPassword", "newPasswordError", "Use 8+ characters with uppercase, lowercase, number and special character.");
    return;
  }
  if (password !== confirm) {
    showError("newPasswordConfirm", "newPasswordConfirmError", "Passwords do not match.");
    return;
  }
  const button = $("#updatePasswordSubmit");
  setLoading(button, true, "Update Password");
  try {
    const { error } = await supabaseClient.auth.updateUser({ password });
    if (error) throw error;
    $("#updatePasswordForm").reset();
    showToast("Password updated. Please sign in with your new password.");
    await supabaseClient.auth.signOut();
    showSection("loginSection");
  } catch (error) {
    showToast(getFriendlyError(error), "error");
  } finally {
    setLoading(button, false, "Update Password");
  }
});

async function loadProfileAndWelcome(user) {
  let name = user.user_metadata?.full_name || user.email?.split("@")[0] || "Friend";
  const { data: profile, error } = await supabaseClient
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .maybeSingle();
  if (error) console.warn("Could not load profile:", error.message);
  if (profile?.full_name) name = profile.full_name;
  $("#welcomeName").textContent = name;
  generateMotivation();
  showSection("welcomeSection");
}

//Auth state: Supabase persists the session across browser refreshes.
supabaseClient.auth.onAuthStateChange(async (event, session) => {
  if (event === "PASSWORD_RECOVERY") {
    showSection("updatePasswordSection");
  } else if (event === "SIGNED_OUT") {
    showSection("loginSection");
  } else if (event === "SIGNED_IN" && session?.user) {
    // Login/signup handlers display the dashboard after loading the profile.
  }
});

// Motivation
const motivations = [
  "Believe in yourself. Great things take time.",
  "Your only limit is your mind.",
  "Dream big, work hard and stay focused.",
  "Every day is a new opportunity to improve.",
  "Small steps every day lead to big results.",
  "Don't stop until you are proud.",
  "Success starts with believing in yourself.",
  "Make today count. Your future is created today."
];
function generateMotivation() {
  const current = $("#motivationText").textContent;
  let next = current;
  if (motivations.length > 1) {
    while (next === current) next = motivations[Math.floor(Math.random() * motivations.length)];
  }
  $("#motivationText").textContent = next;
}
$("#newMotivation").addEventListener("click", generateMotivation);

// Logout
$("#logoutButton").addEventListener("click", async () => {
  try {
    const { error } = await supabaseClient.auth.signOut();
    if (error) throw error;
    showToast("You have logged out successfully.");
    showSection("loginSection");
  } catch (error) {
    showToast(getFriendlyError(error), "error");
  }
});

// Theme preference exists only in current page memory; no browser storage.
$("#themeToggle").addEventListener("click", () => {
  document.body.classList.toggle("light-theme");
  $("#themeToggle").textContent = document.body.classList.contains("light-theme") ? "🌙" : "☀️";
});

// Initial screen. A memory-only session will not survive a page refresh.

// Restore the saved Supabase session when the page loads.
// Restore session and handle email confirmation
async function initializeAuth() {
  try {
    const { data, error } = await supabaseClient.auth.getSession();

    if (error) throw error;

    const emailVerified =
      new URLSearchParams(window.location.search).get("verified") === "1";

    if (emailVerified) {
      if (data.session) {
        await supabaseClient.auth.signOut();
      }

      showSection("loginSection");
      showToast(
        "Email confirmed successfully! You can now log in.",
        "success"
      );

      window.history.replaceState(
        {},
        document.title,
        window.location.pathname
      );

      return;
    }

    if (data.session?.user) {
      await loadProfileAndWelcome(data.session.user);
    } else {
      showSection("loginSection");
    }
  } catch (error) {
    console.error("Session restoration failed:", error);
    showSection("loginSection");
  } finally {
    document.body.classList.remove("auth-checking");
  }
}

initializeAuth();
