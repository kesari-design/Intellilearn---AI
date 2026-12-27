import io
from PIL import Image
import pytesseract
from app.config import settings

if settings.tesseract_cmd:
    pytesseract.pytesseract.tesseract_cmd = settings.tesseract_cmd


def extract_text_from_pixmap(png_bytes: bytes, lang: str = "eng+tel") -> str:
    """
    Runs Tesseract OCR supporting mixed English and Telugu scanned notes.
    Falls back to English only if Telugu traineddata is not installed locally.
    """
    image = Image.open(io.BytesIO(png_bytes))
    try:
        return pytesseract.image_to_string(image, lang=lang).strip()
    except pytesseract.TesseractError:
        return pytesseract.image_to_string(image, lang="eng").strip()
