import os
import re
from typing import List, Dict
import fitz  # PyMuPDF
from app.ingestion.ocr_engine import extract_text_from_pixmap


def _clean_text(text: str) -> str:
    # Normalize line endings and collapse excessive blank lines without losing paragraph structure
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def parse_pdf_pages(file_path: str, enable_ocr: bool = True) -> tuple[List[Dict], bool]:
    """
    Extracts cleaned text per page using PyMuPDF.
    Validates existence, corruption, encryption, and non-emptiness.
    Falls back to Tesseract OCR for scanned pages with sparse embedded text.
    """
    if not file_path or not os.path.exists(file_path):
        raise ValueError("PDF file could not be found on disk.")

    try:
        doc = fitz.open(file_path)
    except Exception as exc:
        raise ValueError(f"Corrupted or unsupported PDF file: {exc}") from exc

    try:
        if doc.is_encrypted:
            raise ValueError("Password-protected PDFs are not supported. Please upload an unlocked PDF.")
        if len(doc) == 0:
            raise ValueError("The uploaded PDF contains zero pages.")

        pages: List[Dict] = []
        used_ocr = False

        for index in range(len(doc)):
            page = doc[index]
            raw_text = (page.get_text("text") or "").strip()

            if len(raw_text) < 40 and enable_ocr:
                try:
                    pix = page.get_pixmap(dpi=200)
                    ocr_text = extract_text_from_pixmap(pix.tobytes("png"))
                    if ocr_text:
                        raw_text = ocr_text
                        used_ocr = True
                except Exception:
                    # Keep whatever embedded text exists if Tesseract isn't available for this page
                    pass

            cleaned = _clean_text(raw_text)
            if cleaned:
                pages.append({
                    "page": index + 1,
                    "text": cleaned,
                })

        if not pages:
            raise ValueError("No readable text could be extracted from this PDF (it may be blank or unreadable).")

        return pages, used_ocr
    finally:
        doc.close()
