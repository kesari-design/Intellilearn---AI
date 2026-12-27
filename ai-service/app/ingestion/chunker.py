from typing import List, Dict
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_core.documents import Document


def chunk_pages(pages: List[Dict], document_id: str, doc_title: str) -> List[Document]:
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=900,
        chunk_overlap=140,
        separators=["\n\n", "\n", ". ", " ", ""],
    )

    chunks: List[Document] = []
    for entry in pages:
        page_num = entry["page"]
        for split_idx, piece in enumerate(splitter.split_text(entry["text"])):
            chunks.append(
                Document(
                    page_content=piece,
                    metadata={
                        "document_id": str(document_id),
                        "doc_title": doc_title,
                        "page": page_num,
                        "chunk_index": split_idx,
                    },
                )
            )
    return chunks
