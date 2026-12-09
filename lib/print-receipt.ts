export function printReceipt(receiptId: string) {
  const printable = document.querySelectorAll<HTMLElement>('[data-receipt-id]')
  document.body.dataset.receiptPrinting = receiptId
  printable.forEach((element) => {
    element.dataset.printVisible = element.dataset.receiptId === receiptId ? 'true' : 'false'
  })
  window.addEventListener('afterprint', () => {
    delete document.body.dataset.receiptPrinting
    printable.forEach((element) => delete element.dataset.printVisible)
  }, { once: true })
  window.print()
}
