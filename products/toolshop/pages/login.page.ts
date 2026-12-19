import { ToolshopUrls } from '../models/toolshop-urls.const';
import { ToolshopBasePage } from './toolshop-base.page';

/** /auth/login — the stand-alone login page (to start a test already logged in). */
export class LoginPage extends ToolshopBasePage {
  elements = {
    emailInput: () => this.page.getByTestId('email'),
    passwordInput: () => this.page.getByTestId('password'),
    loginButton: () => this.page.getByRole('button', { name: 'Login' }),
  };

  async open(): Promise<void> {
    await this.goto(ToolshopUrls.login);
  }

  async login(email: string, password: string): Promise<void> {
    await this.elements.emailInput().fill(email);
    await this.elements.passwordInput().fill(password);
    await this.elements.loginButton().click();
  }
}
