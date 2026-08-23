import { chromium } from "playwright";

async function withPage<T>(fn: (page: import("playwright").Page) => Promise<T>): Promise<T> {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 800, height: 1120 } });
    return await fn(page);
  } finally {
    await browser.close();
  }
}

export async function htmlToPdf(html: string): Promise<Buffer> {
  return withPage(async (page) => {
    await page.setContent(html, { waitUntil: "networkidle" });
    return page.pdf({ format: "A4", printBackground: true, margin: { top: "20px", bottom: "20px" } });
  });
}

export async function htmlToPng(html: string): Promise<Buffer> {
  return withPage(async (page) => {
    await page.setContent(html, { waitUntil: "networkidle" });
    return page.screenshot({ fullPage: true, type: "png" });
  });
}
