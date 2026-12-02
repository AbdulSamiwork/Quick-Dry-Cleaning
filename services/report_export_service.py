"""
QDC Store Terminal - Report Export Service
Generates native Excel (.xlsx) workbooks via openpyxl and A4 Landscape PDF
reports via reportlab for Orders and Sales & Delivery reports.
"""
import os
import logging
from datetime import datetime
from typing import List, Dict, Any

import config

logger = logging.getLogger("qdc.reports")


class ReportExportService:
    @staticmethod
    def _get_downloads_dir() -> str:
        downloads = os.path.join(os.path.expanduser("~"), "Downloads")
        if os.path.isdir(downloads):
            return downloads
        out_dir = os.path.join(config.DATA_DIR, "reports")
        os.makedirs(out_dir, exist_ok=True)
        return out_dir

    @staticmethod
    def _get_reports_dir() -> str:
        out_dir = os.path.join(config.DATA_DIR, "reports")
        os.makedirs(out_dir, exist_ok=True)
        return out_dir

    @classmethod
    def export_excel(cls, title: str, headers: List[str], rows: List[List[Any]], totals_row: List[Any], filename_prefix: str) -> Dict[str, Any]:
        """Generates a formatted .xlsx file in Downloads and opens it."""
        try:
            import openpyxl
            from openpyxl.styles import Font, PatternFill, Alignment, Border, Side

            wb = openpyxl.Workbook()
            ws = wb.active
            ws.title = filename_prefix[:31]

            # Title row
            from services.print_service import PrintService
            store_name = PrintService._format_store_meta()["name"]
            ws.append([f"{store_name} — {title}"])
            ws.merge_cells(start_row=1, start_column=1, end_row=1, end_column=len(headers))
            title_cell = ws.cell(row=1, column=1)
            title_cell.font = Font(name="Calibri", size=13, bold=True, color="064E3B")
            title_cell.alignment = Alignment(horizontal="left", vertical="center")
            ws.row_dimensions[1].height = 24

            ws.append([f"Generated: {datetime.now().strftime('%Y-%m-%d %I:%M %p')}"])
            ws.merge_cells(start_row=2, start_column=1, end_row=2, end_column=len(headers))
            ws.cell(row=2, column=1).font = Font(name="Calibri", size=9, italic=True, color="475569")

            # Header row (row 3)
            ws.append(headers)
            header_fill = PatternFill(start_color="059669", end_color="059669", fill_type="solid")
            header_font = Font(name="Calibri", size=10, bold=True, color="FFFFFF")
            thin_side = Side(style="thin", color="CBD5E1")
            border = Border(left=thin_side, right=thin_side, top=thin_side, bottom=thin_side)

            for col_idx in range(1, len(headers) + 1):
                c = ws.cell(row=3, column=col_idx)
                c.fill = header_fill
                c.font = header_font
                c.alignment = Alignment(horizontal="center", vertical="center")
                c.border = border
            ws.row_dimensions[3].height = 22

            # Data rows
            for r in rows:
                ws.append(r)
                r_idx = ws.max_row
                for col_idx in range(1, len(headers) + 1):
                    c = ws.cell(row=r_idx, column=col_idx)
                    c.font = Font(name="Calibri", size=10, color="1E293B")
                    c.border = border

            # Totals row
            if totals_row:
                ws.append(totals_row)
                t_idx = ws.max_row
                tot_fill = PatternFill(start_color="ECFDF5", end_color="ECFDF5", fill_type="solid")
                tot_font = Font(name="Calibri", size=10, bold=True, color="064E3B")
                for col_idx in range(1, len(headers) + 1):
                    c = ws.cell(row=t_idx, column=col_idx)
                    c.fill = tot_fill
                    c.font = tot_font
                    c.border = border
                ws.row_dimensions[t_idx].height = 22

            # Auto-fit column widths
            for col_idx in range(1, len(headers) + 1):
                max_len = len(str(headers[col_idx - 1]))
                for r_idx in range(4, ws.max_row + 1):
                    val = ws.cell(row=r_idx, column=col_idx).value
                    if val is not None:
                        max_len = max(max_len, len(str(val)))
                col_letter = openpyxl.utils.get_column_letter(col_idx)
                ws.column_dimensions[col_letter].width = min(40, max(11, max_len + 3))

            stamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            out_path = os.path.join(cls._get_downloads_dir(), f"{filename_prefix}_{stamp}.xlsx")
            wb.save(out_path)

            try:
                os.startfile(out_path)
            except Exception as open_err:
                logger.warning(f"Excel saved but could not auto-open: {open_err}")

            return {"success": True, "path": out_path, "filename": os.path.basename(out_path)}
        except Exception as e:
            logger.error(f"export_excel error: {e}")
            return {"success": False, "error": str(e)}

    @classmethod
    def export_pdf_for_print(cls, title: str, subtitle: str, headers: List[str], rows: List[List[Any]], totals_row: List[Any], filename_prefix: str) -> Dict[str, Any]:
        """Generates a clean A4 Landscape PDF report and opens it in the system PDF viewer for printing."""
        try:
            from reportlab.lib.pagesizes import A4, landscape
            from reportlab.lib import colors
            from reportlab.lib.units import mm
            from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
            from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle

            stamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            out_path = os.path.join(cls._get_reports_dir(), f"{filename_prefix}_{stamp}.pdf")

            doc = SimpleDocTemplate(
                out_path,
                pagesize=landscape(A4),
                leftMargin=10 * mm,
                rightMargin=10 * mm,
                topMargin=12 * mm,
                bottomMargin=12 * mm,
            )
            styles = getSampleStyleSheet()
            title_style = ParagraphStyle(
                "QdcTitle",
                parent=styles["Heading2"],
                fontSize=14,
                textColor=colors.HexColor("#064E3B"),
                spaceAfter=2,
            )
            sub_style = ParagraphStyle(
                "QdcSub",
                parent=styles["Normal"],
                fontSize=8.5,
                textColor=colors.HexColor("#475569"),
                spaceAfter=8,
            )
            cell_style = ParagraphStyle(
                "QdcCell",
                parent=styles["Normal"],
                fontSize=7.5,
                leading=9.5,
                textColor=colors.HexColor("#1E293B"),
            )

            from services.print_service import PrintService
            store_name = PrintService._format_store_meta()["name"]
            elements = [
                Paragraph(f"{store_name} — {title}", title_style),
                Paragraph(f"{subtitle} &nbsp;&bull;&nbsp; Generated: {datetime.now().strftime('%Y-%m-%d %I:%M %p')}", sub_style),
                Spacer(1, 2 * mm),
            ]

            table_data = [[Paragraph(f"<b>{h}</b>", ParagraphStyle("Hdr", parent=cell_style, textColor=colors.white)) for h in headers]]
            for r in rows:
                table_data.append([Paragraph(str(val if val is not None else ""), cell_style) for val in r])
            if totals_row:
                table_data.append([Paragraph(f"<b>{val if val is not None else ''}</b>", cell_style) for val in totals_row])

            avail_width = landscape(A4)[0] - 20 * mm
            col_w = avail_width / max(1, len(headers))
            table = Table(table_data, colWidths=[col_w] * len(headers), repeatRows=1)

            style_cmds = [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#059669")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#CBD5E1")),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
                ("LEFTPADDING", (0, 0), (-1, -1), 4),
                ("RIGHTPADDING", (0, 0), (-1, -1), 4),
                ("ROWBACKGROUNDS", (0, 1), (-1, -2 if totals_row else -1), [colors.white, colors.HexColor("#F8FAFC")]),
            ]
            if totals_row:
                style_cmds.extend([
                    ("BACKGROUND", (0, -1), (-1, -1), colors.HexColor("#ECFDF5")),
                    ("LINEABOVE", (0, -1), (-1, -1), 1.2, colors.HexColor("#10B981")),
                ])

            table.setStyle(TableStyle(style_cmds))
            elements.append(table)
            doc.build(elements)

            try:
                os.startfile(out_path)
            except Exception as open_err:
                logger.warning(f"PDF saved but could not auto-open: {open_err}")

            return {"success": True, "path": out_path, "filename": os.path.basename(out_path)}
        except Exception as e:
            logger.error(f"export_pdf_for_print error: {e}")
            return {"success": False, "error": str(e)}
