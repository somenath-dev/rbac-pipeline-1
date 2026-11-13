// @ts-check
const { expect } = require('@playwright/test');
const { BasePage } = require('./BasePage.js');

/**
 * Page Object Model for the ScoreFit Sign-in page (/signin).
 * Generated from authentic DOM element inspection using Playwright resilient locators.
 * Locator Priority: getByRole > getByTestId > getByLabel > getByPlaceholder.
 */
class SigninPage extends BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    super(page);

    // ==========================================
    // 1. Input Form Fields
    // ==========================================
    this.emailInput = page.locator('input[name="email"]')
      .or(page.getByRole('textbox', { name: /email/i }))
      .or(page.getByPlaceholder(/info@fitzo\.com/i));

    this.passwordInput = page.locator('input[name="password"]')
      .or(page.getByRole('textbox', { name: /password/i }))
      .or(page.getByPlaceholder('******'));

    this.keepSignedInCheckbox = page.getByRole('checkbox', { name: /keep me signed in/i })
      .or(page.locator('input[type="checkbox"]'));

    // ==========================================
    // 2. Primary Buttons & Actions
    // ==========================================
    this.signInButton = page.getByRole('button', { name: /^sign in$/i, exact: true });
    this.googleSignInButton = page.getByRole('button', { name: /google/i });
    this.forgotPasswordButton = page.getByRole('button', { name: /forgot password\?/i });
    this.passwordToggleVisibilityButton = page.locator('button.MuiIconButton-edgeEnd');
    this.navMenuButton = page.getByRole('button', { name: /navigation menu/i });

    // ==========================================
    // 3. Navigation Links
    // ==========================================
    this.brandLogoLink = page.getByRole('link', { name: /scorefit business/i });
    this.pricingLink = page.getByRole('link', { name: /pricing/i });
    this.featuresLink = page.getByRole('link', { name: /features/i });
    this.helpSupportLink = page.getByRole('link', { name: /help & support/i });
    this.headerSignUpLink = page.getByRole('link', { name: /^sign up$/i });
    this.contactUsLink = page.getByRole('link', { name: /contact us/i });
    this.registerLink = page.getByRole('link', { name: /^register$/i });
    this.termsLink = page.getByRole('link', { name: /terms & conditions/i });
    this.privacyLink = page.getByRole('link', { name: /privacy policy/i });
  }

  // ==========================================
  // Operational Helper Methods
  // ==========================================

  /**
   * Navigates directly to the sign-in page.
   */
  async goto() {
    await this.navigate('/signin');
  }

  /**
   * Fill out the login credentials.
   * @param {string} email
   * @param {string} password
   * @param {boolean} [keepSignedIn=true]
   */
  async fillCredentials(email, password, keepSignedIn = true) {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);

    if (keepSignedIn) {
      if (await this.keepSignedInCheckbox.isVisible().catch(() => false)) {
        await this.keepSignedInCheckbox.check();
      }
    }
  }

  /**
   * Performs the full sign-in operation.
   * @param {string} email
   * @param {string} password
   * @param {boolean} [keepSignedIn=true]
   */
  async login(email, password, keepSignedIn = true) {
    await this.fillCredentials(email, password, keepSignedIn);
    await this.signInButton.click();
    await this.waitForAppReady();
  }

  /**
   * Toggles the visibility of the entered password.
   */
  async togglePasswordVisibility() {
    await this.passwordToggleVisibilityButton.click();
  }

  /**
   * Clicks the Google sign-in button.
   */
  async clickGoogleSignIn() {
    await this.googleSignInButton.click();
  }

  /**
   * Navigates to registration page via the Register link.
   */
  async clickRegister() {
    await this.registerLink.click();
  }

  /**
   * Clicks the Forgot Password link/button.
   */
  async clickForgotPassword() {
    await this.forgotPasswordButton.click();
  }
}

module.exports = { SigninPage };

