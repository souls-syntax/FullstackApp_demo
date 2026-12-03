package com.testnexus.service;

import com.testnexus.entity.SystemSetting;
import com.testnexus.repository.SystemSettingRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.Optional;

@Service
public class SystemSettingService {
    private final SystemSettingRepository systemSettingRepository;

    public SystemSettingService(SystemSettingRepository systemSettingRepository) {
        this.systemSettingRepository = systemSettingRepository;
    }

    public Optional<SystemSetting> getSetting(String key) {
        return systemSettingRepository.findBySettingKey(key);
    }

    public String get(String key) {
        return systemSettingRepository.findBySettingKey(key)
                .map(SystemSetting::getSettingValue)
                .orElse(null);
    }

    @Transactional
    public SystemSetting set(String key, String value, String description, String settingType) {
        SystemSetting setting = systemSettingRepository.findBySettingKey(key)
                .orElse(new SystemSetting());
        setting.setSettingKey(key);
        setting.setSettingValue(value);
        setting.setDescription(description);
        setting.setSettingType(settingType != null && !settingType.isBlank() ? settingType : "STRING");
        return systemSettingRepository.save(setting);
    }

    @Transactional
    public SystemSetting getOrCreate(String key, String defaultValue, String description, String settingType) {
        return systemSettingRepository.findBySettingKey(key)
                .orElseGet(() -> set(key, defaultValue, description, settingType));
    }

    public List<SystemSetting> getAll() {
        return systemSettingRepository.findAll();
    }
}