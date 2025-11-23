const AWS = require('aws-sdk');
const path = require('path');
const fs = require('fs');

/**
 * Storage Service
 * Handles file uploads to AWS S3 or local storage
 */
class StorageService {
    constructor() {
        this.s3 = null;
        this.bucket = process.env.AWS_S3_BUCKET_NAME;
        this.useS3 = false;
        this.localStoragePath = path.join(__dirname, '../../uploads');

        this.initialize();
    }

    /**
     * Initialize storage service
     */
    initialize() {
        // Check if AWS S3 is configured
        if (process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY && this.bucket) {
            this.s3 = new AWS.S3({
                accessKeyId: process.env.AWS_ACCESS_KEY_ID,
                secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
                region: process.env.AWS_REGION || 'us-east-1'
            });
            this.useS3 = true;
            console.log('✅ Storage service initialized with AWS S3');
        } else {
            // Use local storage as fallback
            if (!fs.existsSync(this.localStoragePath)) {
                fs.mkdirSync(this.localStoragePath, { recursive: true });
            }
            console.log('⚠️ AWS S3 not configured. Using local storage at:', this.localStoragePath);
        }
    }

    /**
     * Upload file
     * @param {Object} file - File object from multer
     * @param {string} folder - Folder name (e.g., 'kyc', 'profile')
     * @param {string} userId - User ID
     * @returns {Promise<Object>}
     */
    async uploadFile(file, folder, userId) {
        try {
            const timestamp = Date.now();
            const ext = path.extname(file.originalname);
            const filename = `${userId}_${timestamp}${ext}`;
            const key = `${folder}/${filename}`;

            if (this.useS3) {
                // Upload to S3
                const params = {
                    Bucket: this.bucket,
                    Key: key,
                    Body: file.buffer,
                    ContentType: file.mimetype,
                    ACL: 'private'
                };

                const result = await this.s3.upload(params).promise();

                return {
                    success: true,
                    url: result.Location,
                    key: result.Key,
                    storage: 's3'
                };
            } else {
                // Save to local storage
                const folderPath = path.join(this.localStoragePath, folder);
                if (!fs.existsSync(folderPath)) {
                    fs.mkdirSync(folderPath, { recursive: true });
                }

                const filePath = path.join(folderPath, filename);
                fs.writeFileSync(filePath, file.buffer);

                return {
                    success: true,
                    url: `/uploads/${folder}/${filename}`,
                    key: key,
                    storage: 'local',
                    path: filePath
                };
            }
        } catch (error) {
            console.error('Upload file error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Upload multiple files
     * @param {Array} files - Array of file objects
     * @param {string} folder - Folder name
     * @param {string} userId - User ID
     * @returns {Promise<Array>}
     */
    async uploadMultipleFiles(files, folder, userId) {
        const uploadPromises = files.map(file => this.uploadFile(file, folder, userId));
        return await Promise.all(uploadPromises);
    }

    /**
     * Delete file
     * @param {string} key - File key/path
     * @returns {Promise<Object>}
     */
    async deleteFile(key) {
        try {
            if (this.useS3) {
                // Delete from S3
                const params = {
                    Bucket: this.bucket,
                    Key: key
                };

                await this.s3.deleteObject(params).promise();

                return {
                    success: true,
                    message: 'File deleted from S3'
                };
            } else {
                // Delete from local storage
                const filePath = path.join(this.localStoragePath, key);
                if (fs.existsSync(filePath)) {
                    fs.unlinkSync(filePath);
                }

                return {
                    success: true,
                    message: 'File deleted from local storage'
                };
            }
        } catch (error) {
            console.error('Delete file error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Get signed URL for private file (S3 only)
     * @param {string} key - File key
     * @param {number} expiresIn - URL expiration in seconds
     * @returns {Promise<string>}
     */
    async getSignedUrl(key, expiresIn = 3600) {
        if (!this.useS3) {
            return `/uploads/${key}`;
        }

        try {
            const params = {
                Bucket: this.bucket,
                Key: key,
                Expires: expiresIn
            };

            const url = await this.s3.getSignedUrlPromise('getObject', params);
            return url;
        } catch (error) {
            console.error('Get signed URL error:', error);
            return null;
        }
    }

    /**
     * Check if file exists
     * @param {string} key - File key
     * @returns {Promise<boolean>}
     */
    async fileExists(key) {
        try {
            if (this.useS3) {
                const params = {
                    Bucket: this.bucket,
                    Key: key
                };

                await this.s3.headObject(params).promise();
                return true;
            } else {
                const filePath = path.join(this.localStoragePath, key);
                return fs.existsSync(filePath);
            }
        } catch (error) {
            return false;
        }
    }

    /**
     * Get file metadata
     * @param {string} key - File key
     * @returns {Promise<Object>}
     */
    async getFileMetadata(key) {
        try {
            if (this.useS3) {
                const params = {
                    Bucket: this.bucket,
                    Key: key
                };

                const metadata = await this.s3.headObject(params).promise();
                return {
                    success: true,
                    size: metadata.ContentLength,
                    contentType: metadata.ContentType,
                    lastModified: metadata.LastModified
                };
            } else {
                const filePath = path.join(this.localStoragePath, key);
                const stats = fs.statSync(filePath);
                return {
                    success: true,
                    size: stats.size,
                    lastModified: stats.mtime
                };
            }
        } catch (error) {
            console.error('Get file metadata error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Validate file type
     * @param {Object} file - File object
     * @param {Array} allowedTypes - Allowed MIME types
     * @returns {boolean}
     */
    validateFileType(file, allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf']) {
        return allowedTypes.includes(file.mimetype);
    }

    /**
     * Validate file size
     * @param {Object} file - File object
     * @param {number} maxSize - Max size in bytes (default 5MB)
     * @returns {boolean}
     */
    validateFileSize(file, maxSize = 5 * 1024 * 1024) {
        return file.size <= maxSize;
    }
}

module.exports = new StorageService();
