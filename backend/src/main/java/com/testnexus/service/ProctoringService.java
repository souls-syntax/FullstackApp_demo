package com.testnexus.service;

import com.testnexus.entity.Exam;
import com.testnexus.entity.User;
import com.testnexus.entity.WebcamSnapshot;
import com.testnexus.repository.ExamRepository;
import com.testnexus.repository.UserRepository;
import com.testnexus.repository.WebcamSnapshotRepository;
import com.testnexus.websocket.ExamWebSocketHandler;
import jakarta.annotation.PostConstruct;
import jakarta.persistence.EntityNotFoundException;
import org.bytedeco.opencv.global.opencv_imgcodecs;
import org.bytedeco.opencv.opencv_core.Mat;
import org.bytedeco.opencv.opencv_core.RectVector;
import org.bytedeco.opencv.opencv_objdetect.CascadeClassifier;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import java.io.File;
import java.io.FileOutputStream;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Base64;
import java.util.List;

@Service
public class ProctoringService {
    private static final Logger log = LoggerFactory.getLogger(ProctoringService.class);
    private final WebcamSnapshotRepository snapshotRepository;
    private final ExamRepository examRepository;
    private final UserRepository userRepository;
    private final ExamWebSocketHandler wsHandler;

    @Value("${app.upload.dir}") private String uploadDir;
    private CascadeClassifier faceDetector;

    public ProctoringService(WebcamSnapshotRepository snapshotRepository, ExamRepository examRepository,
                              UserRepository userRepository, ExamWebSocketHandler wsHandler) {
        this.snapshotRepository = snapshotRepository; this.examRepository = examRepository;
        this.userRepository = userRepository; this.wsHandler = wsHandler;
    }

    @PostConstruct
    public void initFaceDetector() {
        try {
            var inputStream = getClass().getResourceAsStream("/META-INF/haarcascades/haarcascade_frontalface_default.xml");
            if (inputStream == null) { log.warn("Haar cascade not found — face detection disabled"); faceDetector = null; return; }
            File tempFile = File.createTempFile("haarcascade_frontalface_default", ".xml");
            tempFile.deleteOnExit();
            try (FileOutputStream fos = new FileOutputStream(tempFile)) { fos.write(inputStream.readAllBytes()); }
            faceDetector = new CascadeClassifier(tempFile.getAbsolutePath());
            if (faceDetector.empty()) { log.warn("Face detector empty — face detection disabled"); faceDetector = null; }
            else log.info("Face detector loaded successfully");
        } catch (Exception e) { log.warn("Face detector init failed: {}", e.getMessage()); faceDetector = null; }
    }

    public String processSnapshot(Long examId, Long studentId, String base64Image) {
        Exam exam = examRepository.findById(examId).orElseThrow(() -> new EntityNotFoundException("Exam not found: " + examId));
        User student = userRepository.findById(studentId).orElseThrow(() -> new EntityNotFoundException("Student not found: " + studentId));
        String filename = saveImage(base64Image, examId, studentId);
        String filePath = uploadDir + "/" + filename;
        String faceStatus = detectFaces(filePath);
        WebcamSnapshot snapshot = WebcamSnapshot.builder().exam(exam).student(student).filePath(filePath).faceStatus(faceStatus).build();
        snapshotRepository.save(snapshot);
        if (!faceStatus.equals("ok")) wsHandler.sendFaceAlert(examId, studentId, faceStatus);
        return faceStatus;
    }

    public List<WebcamSnapshot> getSnapshots(Long examId, Long studentId) {
        return snapshotRepository.findByStudentIdAndExamId(studentId, examId);
    }

    private String saveImage(String base64Image, Long examId, Long studentId) {
        try {
            String data = base64Image.contains(",") ? base64Image.split(",")[1] : base64Image;
            byte[] bytes = Base64.getDecoder().decode(data);
            String timestamp = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd_HHmmss_SSS"));
            String filename = String.format("exam%d_student%d_%s.jpg", examId, studentId, timestamp);
            File dir = new File(uploadDir); if (!dir.exists()) dir.mkdirs();
            File file = new File(dir, filename);
            try (FileOutputStream fos = new FileOutputStream(file)) { fos.write(bytes); }
            return filename;
        } catch (Exception e) { log.error("Failed to save snapshot: {}", e.getMessage()); return "unknown.jpg"; }
    }

    private String detectFaces(String imagePath) {
        if (faceDetector == null) return "ok";
        try {
            Mat image = opencv_imgcodecs.imread(imagePath, opencv_imgcodecs.IMREAD_GRAYSCALE);
            if (image.empty()) return "ok";
            RectVector faces = new RectVector();
            faceDetector.detectMultiScale(image, faces);
            long count = faces.size();
            image.release(); faces.close();
            if (count == 0) return "no_face";
            if (count > 1) return "multi_face";
            return "ok";
        } catch (Exception e) { log.error("Face detection error: {}", e.getMessage()); return "ok"; }
    }
}
