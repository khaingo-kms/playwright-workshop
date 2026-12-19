import { ToolshopUrls } from '../models/toolshop-urls.const';
import { ToolshopBasePage } from './toolshop-base.page';

/** /account/invoices — My account → Invoices (AC6). */
export class InvoicesPage extends ToolshopBasePage {
  elements = {
    invoiceRows: () => this.page.getByRole('row').filter({ hasText: /INV-/ }),
    invoiceRow: (invoiceNumber: string) => this.elements.invoiceRows().filter({ hasText: invoiceNumber }),
  };

  async open(): Promise<void> {
    await this.goto(ToolshopUrls.invoices);
  }

  /** The text of every invoice row, top to bottom. */
  async readRows(): Promise<string[]> {
    return this.elements.invoiceRows().allInnerTexts();
  }
}
