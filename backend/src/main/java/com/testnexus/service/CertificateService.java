package com.testnexus.service;

import com.testnexus.entity.Certificate;
import com.testnexus.entity.ExamResult;
import com.testnexus.entity.User;
import com.testnexus.repository.CertificateRepository;
import com.testnexus.repository.ExamResultRepository;
import com.itextpdf.io.font.constants.StandardFonts;
import com.itextpdf.kernel.colors.ColorConstants;
import com.itextpdf.kernel.colors.DeviceRgb;
import com.itextpdf.kernel.font.PdfFont;
import com.itextpdf.kernel.font.PdfFontFactory;
import com.itextpdf.kernel.geom.PageSize;
import com.itextpdf.kernel.pdf.PdfDocument;
import com.itextpdf.kernel.pdf.PdfWriter;
import com.itextpdf.kernel.pdf.canvas.PdfCanvas;
import com.itextpdf.layout.Document;
import com.itextpdf.layout.borders.Border;
import com.itextpdf.layout.borders.SolidBorder;
import com.itextpdf.layout.element.Cell;
import com.itextpdf.layout.element.Paragraph;
import com.itextpdf.layout.element.Table;
import com.itextpdf.layout.element.Text;
import com.itextpdf.layout.properties.HorizontalAlignment;
import com.itextpdf.layout.properties.TextAlignment;
import com.itextpdf.layout.properties.UnitValue;
import jakarta.persistence.EntityNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.ByteArrayOutputStream;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

@Service
public class CertificateService {
    private static final org.slf4j.Logger log = org.slf4j.LoggerFactory.getLogger(CertificateService.class);
    private static final String ALPHANUM = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no O/0/I/1 confusion
    private final ExamResultRepository examResultRepository;
    private final CertificateRepository certificateRepository;
    private final AuditLogService auditLogService;
    private final SecureRandom random = new SecureRandom();

    public CertificateService(ExamResultRepository examResultRepository, CertificateRepository certificateRepository, AuditLogService auditLogService) {
        this.examResultRepository = examResultRepository;
        this.certificateRepository = certificateRepository;
        this.auditLogService = auditLogService;
    }

    /**
     * Explicit issuance step — students cannot self-issue. Only passing results from
     * exams marked as a Final Exam are eligible (mirrors TestNexus's Certificates page).
     */
    @Transactional
    public Certificate issue(Long resultId, User issuer) {
        ExamResult result = examResultRepository.findById(resultId)
                .orElseThrow(() -> new EntityNotFoundException("Result not found: " + resultId));
        if (!result.isPassed()) throw new IllegalArgumentException("Certificate can only be issued for a passing result");
        if (!result.isFinalExam()) throw new IllegalArgumentException("Only Final Exam results are eligible for certificates");
        if (result.isCertificateIssued()) throw new IllegalArgumentException("A certificate has already been issued for this result");

        String certId = generateCertId();
        Certificate cert = Certificate.builder()
                .certId(certId).examResult(result)
                .studentName(result.getStudent().getName()).examTitle(result.getExamTitle())
                .grade(result.getGrade()).percentage(result.getPercentage()).issuedBy(issuer).build();
        Certificate saved = certificateRepository.save(cert);

        result.setCertificateIssued(true);
        result.setCertId(certId);
        result.setCertIssuedDate(LocalDateTime.now());
        examResultRepository.save(result);
        auditLogService.log(issuer, "ISSUE_CERTIFICATE", "Certificate", saved.getId(), null, certId + " for " + result.getStudent().getName());
        return saved;
    }

    public Certificate getByCertId(String certId) {
        return certificateRepository.findByCertId(certId).orElseThrow(() -> new EntityNotFoundException("Certificate not found: " + certId));
    }

    /** TN-2026-K3J9F-A1F9 style ID, matching TestNexus's genCertId() format. */
    private String generateCertId() {
        String id;
        do { id = "TN-" + java.time.Year.now().getValue() + "-" + randomChunk(5) + "-" + randomChunk(4); }
        while (certificateRepository.findByCertId(id).isPresent());
        return id;
    }

    private String randomChunk(int len) {
        StringBuilder sb = new StringBuilder(len);
        for (int i = 0; i < len; i++) sb.append(ALPHANUM.charAt(random.nextInt(ALPHANUM.length())));
        return sb.toString();
    }

    // Brand colors
    private static final DeviceRgb COLOR_PRIMARY    = new DeviceRgb(79, 70, 229);   // indigo-600
    private static final DeviceRgb COLOR_SECONDARY  = new DeviceRgb(16, 185, 129);  // emerald-500
    private static final DeviceRgb COLOR_GOLD       = new DeviceRgb(245, 158, 11);  // amber-500
    private static final DeviceRgb COLOR_DARK       = new DeviceRgb(17, 24, 39);    // gray-900
    private static final DeviceRgb COLOR_MUTED      = new DeviceRgb(107, 114, 128); // gray-500
    private static final DeviceRgb COLOR_BG_LIGHT   = new DeviceRgb(238, 242, 255); // indigo-50

    /**
     * Renders the PDF for an ALREADY-ISSUED certificate. Returns raw PDF bytes —
     * caller streams them to the HTTP response. Throws if not yet issued.
     */
    public byte[] generateCertificate(Long resultId) {
        ExamResult result = examResultRepository.findById(resultId)
                .orElseThrow(() -> new EntityNotFoundException("Result not found: " + resultId));

        if (!result.isCertificateIssued()) {
            throw new IllegalArgumentException(
                    "No certificate has been issued for this result yet");
        }

        try {
            return buildPdf(result);
        } catch (Exception e) {
            log.error("Certificate generation failed for result {}: {}", resultId, e.getMessage());
            throw new RuntimeException("Failed to generate certificate: " + e.getMessage());
        }
    }

    // ── PDF construction ──────────────────────────────────────────────────────

    private byte[] buildPdf(ExamResult result) throws Exception {
        ByteArrayOutputStream baos = new ByteArrayOutputStream();

        PdfWriter   writer   = new PdfWriter(baos);
        PdfDocument pdfDoc   = new PdfDocument(writer);
        Document    document = new Document(pdfDoc, PageSize.A4.rotate()); // landscape

        PdfFont fontBold    = PdfFontFactory.createFont(StandardFonts.HELVETICA_BOLD);
        PdfFont fontRegular = PdfFontFactory.createFont(StandardFonts.HELVETICA);
        PdfFont fontItalic  = PdfFontFactory.createFont(StandardFonts.HELVETICA_OBLIQUE);

        float pageWidth  = PageSize.A4.rotate().getWidth();
        float pageHeight = PageSize.A4.rotate().getHeight();

        document.setMargins(40, 50, 40, 50);

        // ── Background ────────────────────────────────────────────────────────
        PdfCanvas canvas = new PdfCanvas(pdfDoc.addNewPage());
        canvas.setFillColor(COLOR_BG_LIGHT);
        canvas.rectangle(0, 0, pageWidth, pageHeight);
        canvas.fill();

        // Outer decorative border (double)
        canvas.setStrokeColor(COLOR_PRIMARY);
        canvas.setLineWidth(3f);
        canvas.rectangle(20, 20, pageWidth - 40, pageHeight - 40);
        canvas.stroke();
        canvas.setStrokeColor(COLOR_GOLD);
        canvas.setLineWidth(1.5f);
        canvas.rectangle(28, 28, pageWidth - 56, pageHeight - 56);
        canvas.stroke();

        // ── Header band ───────────────────────────────────────────────────────
        canvas.setFillColor(COLOR_PRIMARY);
        canvas.rectangle(20, pageHeight - 100, pageWidth - 40, 80);
        canvas.fill();

        document.add(new Paragraph()
                .add(new Text("TestNexus").setFont(fontBold).setFontSize(28)
                        .setFontColor(ColorConstants.WHITE))
                .add(new Text("  ·  Online Examination Platform")
                        .setFont(fontRegular).setFontSize(14)
                        .setFontColor(new DeviceRgb(199, 210, 254)))
                .setTextAlignment(TextAlignment.CENTER)
                .setMarginTop(8));

        // ── Certificate title ─────────────────────────────────────────────────
        document.add(new Paragraph()
                .add(new Text("CERTIFICATE OF ACHIEVEMENT")
                        .setFont(fontBold).setFontSize(22)
                        .setFontColor(COLOR_DARK)
                        .setCharacterSpacing(3f))
                .setTextAlignment(TextAlignment.CENTER)
                .setMarginTop(30));

        document.add(new Paragraph("This is to certify that")
                .setFont(fontItalic).setFontSize(13)
                .setFontColor(COLOR_MUTED)
                .setTextAlignment(TextAlignment.CENTER)
                .setMarginTop(6));

        // ── Student name (prominent) ──────────────────────────────────────────
        document.add(new Paragraph(result.getStudent().getName().toUpperCase())
                .setFont(fontBold).setFontSize(34)
                .setFontColor(COLOR_PRIMARY)
                .setTextAlignment(TextAlignment.CENTER)
                .setMarginTop(4).setMarginBottom(4));

        // Underline decoration
        Table underline = new Table(UnitValue.createPercentArray(new float[]{1}))
                .setWidth(UnitValue.createPercentValue(40))
                .setHorizontalAlignment(HorizontalAlignment.CENTER)
                .setBorder(Border.NO_BORDER);
        underline.addCell(new Cell().add(new Paragraph(""))
                .setBorderBottom(new SolidBorder(COLOR_GOLD, 2))
                .setBorderTop(Border.NO_BORDER)
                .setBorderLeft(Border.NO_BORDER)
                .setBorderRight(Border.NO_BORDER)
                .setPaddingBottom(2));
        document.add(underline);

        // ── Exam details ──────────────────────────────────────────────────────
        document.add(new Paragraph()
                .add(new Text("has successfully completed the examination\n")
                        .setFont(fontItalic).setFontSize(13).setFontColor(COLOR_MUTED))
                .add(new Text("\"" + result.getExam().getTitle() + "\"")
                        .setFont(fontBold).setFontSize(18).setFontColor(COLOR_DARK))
                .setTextAlignment(TextAlignment.CENTER)
                .setMarginTop(14));

        // ── Score table ───────────────────────────────────────────────────────
        Table scoreTable = new Table(UnitValue.createPercentArray(new float[]{1, 1, 1, 1}))
                .setWidth(UnitValue.createPercentValue(70))
                .setHorizontalAlignment(HorizontalAlignment.CENTER)
                .setMarginTop(20).setMarginBottom(20);

        addScoreCell(scoreTable, "Score", result.getTotalScore() + " / " + result.getMaxScore(),
                fontBold, fontRegular, COLOR_PRIMARY);
        addScoreCell(scoreTable, "Percentage", result.getPercentage() + "%",
                fontBold, fontRegular, COLOR_SECONDARY);
        addScoreCell(scoreTable, "Grade", result.getGrade(),
                fontBold, fontRegular, COLOR_GOLD);
        addScoreCell(scoreTable, "Status", "PASSED",
                fontBold, fontRegular, COLOR_SECONDARY);

        document.add(scoreTable);

        // ── Date and certificate ID ───────────────────────────────────────────
        String dateStr = result.getSubmittedAt() != null
                ? result.getSubmittedAt().format(DateTimeFormatter.ofPattern("MMMM dd, yyyy"))
                : "N/A";

        Table footer = new Table(UnitValue.createPercentArray(new float[]{1, 1}))
                .setWidth(UnitValue.createPercentValue(80))
                .setHorizontalAlignment(HorizontalAlignment.CENTER)
                .setBorder(Border.NO_BORDER)
                .setMarginTop(10);

        footer.addCell(new Cell()
                .add(new Paragraph("Date of Completion")
                        .setFont(fontBold).setFontSize(10).setFontColor(COLOR_MUTED))
                .add(new Paragraph(dateStr)
                        .setFont(fontBold).setFontSize(13).setFontColor(COLOR_DARK))
                .setBorder(Border.NO_BORDER)
                .setTextAlignment(TextAlignment.CENTER));

        footer.addCell(new Cell()
                .add(new Paragraph("Certificate ID")
                        .setFont(fontBold).setFontSize(10).setFontColor(COLOR_MUTED))
                .add(new Paragraph(result.getCertId() != null ? result.getCertId() : ("TN-" + String.format("%06d", result.getId())))
                        .setFont(fontBold).setFontSize(13).setFontColor(COLOR_DARK))
                .setBorder(Border.NO_BORDER)
                .setTextAlignment(TextAlignment.CENTER));

        document.add(footer);

        // ── Bottom band ───────────────────────────────────────────────────────
        PdfCanvas canvas2 = new PdfCanvas(pdfDoc.getFirstPage());
        canvas2.setFillColor(COLOR_PRIMARY);
        canvas2.rectangle(20, 20, pageWidth - 40, 36);
        canvas2.fill();

        document.close();
        return baos.toByteArray();
    }

    private void addScoreCell(Table table, String label, String value,
                               PdfFont bold, PdfFont regular, DeviceRgb color) {
        Cell cell = new Cell()
                .add(new Paragraph(label).setFont(regular).setFontSize(9)
                        .setFontColor(COLOR_MUTED).setTextAlignment(TextAlignment.CENTER))
                .add(new Paragraph(value).setFont(bold).setFontSize(16)
                        .setFontColor(color).setTextAlignment(TextAlignment.CENTER))
                .setBackgroundColor(ColorConstants.WHITE)
                .setBorder(new SolidBorder(color, 1.5f))
                .setPadding(10);
        table.addCell(cell);
    }
}
