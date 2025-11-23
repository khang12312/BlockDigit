'use client';

import { useState } from 'react';
import { 
  Shield, 
  Upload, 
  Camera, 
  FileText, 
  CheckCircle, 
  XCircle, 
  Clock, 
  AlertTriangle,
  User,
  CreditCard,
  MapPin,
  Phone,
  Mail,
  Calendar,
  Eye,
  Download,
  DollarSign
} from 'lucide-react';

export default function KYCPage() {
  const [kycStatus, setKycStatus] = useState('not_started'); // not_started, pending, verified, rejected
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    personalInfo: {
      firstName: '',
      lastName: '',
      dateOfBirth: '',
      nationality: '',
      phoneNumber: '',
      address: ''
    },
    documents: {
      idDocument: null,
      proofOfAddress: null,
      selfie: null
    },
    financialInfo: {
      bankName: '',
      accountNumber: '',
      accountHolderName: '',
      bankCountry: '',
      swiftCode: '',
      sourceOfFunds: '',
      occupation: '',
      annualIncome: ''
    }
  });

  const kycSteps = [
    { id: 1, title: 'Personal Information', icon: User, completed: false },
    { id: 2, title: 'Document Upload', icon: FileText, completed: false },
    { id: 3, title: 'Identity Verification', icon: Camera, completed: false },
    { id: 4, title: 'Financial Information', icon: CreditCard, completed: false },
    { id: 5, title: 'Review & Submit', icon: CheckCircle, completed: false }
  ];

  const handleFileUpload = (type: string, file: File) => {
    setFormData(prev => ({
      ...prev,
      documents: {
        ...prev.documents,
        [type]: file
      }
    }));
  };

  const renderKycStatus = () => {
    switch (kycStatus) {
      case 'verified':
        return (
          <div className="card p-8 text-center">
            <div className="w-20 h-20 bg-success-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-10 h-10 text-success-400" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">KYC Verified</h2>
            <p className="text-secondary-300 mb-6">
              Your identity has been successfully verified. You can now access all platform features.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-secondary-800/50 rounded-lg">
                <h3 className="text-white font-medium mb-2">Withdrawal Limit</h3>
                <p className="text-success-400 text-xl font-bold">$50,000/day</p>
              </div>
              <div className="p-4 bg-secondary-800/50 rounded-lg">
                <h3 className="text-white font-medium mb-2">Mining Rewards</h3>
                <p className="text-success-400 text-xl font-bold">Unlocked</p>
              </div>
              <div className="p-4 bg-secondary-800/50 rounded-lg">
                <h3 className="text-white font-medium mb-2">Referral Payouts</h3>
                <p className="text-success-400 text-xl font-bold">Enabled</p>
              </div>
            </div>
          </div>
        );

      case 'pending':
        return (
          <div className="card p-8 text-center">
            <div className="w-20 h-20 bg-warning-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <Clock className="w-10 h-10 text-warning-400" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">KYC Under Review</h2>
            <p className="text-secondary-300 mb-6">
              Your documents are being reviewed. This process typically takes 24-48 hours.
            </p>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-secondary-800/50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <FileText className="w-5 h-5 text-primary-400" />
                  <span className="text-white">Identity Document</span>
                </div>
                <CheckCircle className="w-5 h-5 text-success-400" />
              </div>
              <div className="flex items-center justify-between p-4 bg-secondary-800/50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <MapPin className="w-5 h-5 text-primary-400" />
                  <span className="text-white">Proof of Address</span>
                </div>
                <CheckCircle className="w-5 h-5 text-success-400" />
              </div>
              <div className="flex items-center justify-between p-4 bg-secondary-800/50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <Camera className="w-5 h-5 text-primary-400" />
                  <span className="text-white">Selfie Verification</span>
                </div>
                <Clock className="w-5 h-5 text-warning-400" />
              </div>
            </div>
          </div>
        );

      case 'rejected':
        return (
          <div className="card p-8 text-center">
            <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <XCircle className="w-10 h-10 text-red-400" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">KYC Rejected</h2>
            <p className="text-secondary-300 mb-6">
              Your KYC application was rejected. Please review the issues below and resubmit.
            </p>
            <div className="space-y-3 mb-6">
              <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg text-left">
                <div className="flex items-center space-x-2 mb-2">
                  <AlertTriangle className="w-4 h-4 text-red-400" />
                  <span className="text-red-400 font-medium">Document Quality</span>
                </div>
                <p className="text-secondary-300 text-sm">
                  The uploaded ID document is blurry or incomplete. Please upload a clear, high-quality image.
                </p>
              </div>
              <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg text-left">
                <div className="flex items-center space-x-2 mb-2">
                  <AlertTriangle className="w-4 h-4 text-red-400" />
                  <span className="text-red-400 font-medium">Address Mismatch</span>
                </div>
                <p className="text-secondary-300 text-sm">
                  The address on your proof of address document doesn't match the address provided in your profile.
                </p>
              </div>
            </div>
            <button 
              onClick={() => setKycStatus('not_started')}
              className="btn btn-primary"
            >
              Start New Application
            </button>
          </div>
        );

      default:
        return renderKycForm();
    }
  };

  const renderKycForm = () => (
    <div className="space-y-8">
      {/* Progress Steps */}
      <div className="card p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-white">KYC Verification Process</h2>
          <div className="text-sm text-secondary-300">
            Step {currentStep} of {kycSteps.length}
          </div>
        </div>
        
        <div className="flex items-center justify-between">
          {kycSteps.map((step, index) => (
            <div key={step.id} className="flex items-center">
              <div className={`flex items-center justify-center w-10 h-10 rounded-full border-2 ${
                currentStep >= step.id 
                  ? 'bg-primary-500 border-primary-500 text-white' 
                  : 'border-secondary-600 text-secondary-400'
              }`}>
                <step.icon className="w-5 h-5" />
              </div>
              <div className="ml-3">
                <p className={`text-sm font-medium ${
                  currentStep >= step.id ? 'text-white' : 'text-secondary-400'
                }`}>
                  {step.title}
                </p>
              </div>
              {index < kycSteps.length - 1 && (
                <div className={`w-16 h-0.5 mx-4 ${
                  currentStep > step.id ? 'bg-primary-500' : 'bg-secondary-600'
                }`} />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Step Content */}
      <div className="card p-6">
        {currentStep === 1 && (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold text-white">Personal Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-secondary-200 mb-2">
                  First Name *
                </label>
                <input
                  type="text"
                  className="input"
                  placeholder="Enter your first name"
                  value={formData.personalInfo.firstName}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    personalInfo: { ...prev.personalInfo, firstName: e.target.value }
                  }))}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-secondary-200 mb-2">
                  Last Name *
                </label>
                <input
                  type="text"
                  className="input"
                  placeholder="Enter your last name"
                  value={formData.personalInfo.lastName}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    personalInfo: { ...prev.personalInfo, lastName: e.target.value }
                  }))}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-secondary-200 mb-2">
                  Date of Birth *
                </label>
                <input
                  type="date"
                  className="input"
                  value={formData.personalInfo.dateOfBirth}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    personalInfo: { ...prev.personalInfo, dateOfBirth: e.target.value }
                  }))}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-secondary-200 mb-2">
                  Nationality *
                </label>
                <select 
                  className="input"
                  value={formData.personalInfo.nationality}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    personalInfo: { ...prev.personalInfo, nationality: e.target.value }
                  }))}
                >
                  <option value="">Select nationality</option>
                  <option value="US">United States</option>
                  <option value="UK">United Kingdom</option>
                  <option value="CA">Canada</option>
                  <option value="AU">Australia</option>
                  <option value="DE">Germany</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-secondary-200 mb-2">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  className="input"
                  placeholder="+1 (555) 123-4567"
                  value={formData.personalInfo.phoneNumber}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    personalInfo: { ...prev.personalInfo, phoneNumber: e.target.value }
                  }))}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-secondary-200 mb-2">
                  Address *
                </label>
                <input
                  type="text"
                  className="input"
                  placeholder="Enter your full address"
                  value={formData.personalInfo.address}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    personalInfo: { ...prev.personalInfo, address: e.target.value }
                  }))}
                />
              </div>
            </div>
          </div>
        )}

        {currentStep === 2 && (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold text-white">Document Upload</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* ID Document */}
              <div className="space-y-4">
                <h4 className="text-white font-medium">Government ID *</h4>
                <div className="border-2 border-dashed border-secondary-600 rounded-lg p-6 text-center hover:border-primary-500 transition-colors">
                  <Upload className="w-8 h-8 text-secondary-400 mx-auto mb-2" />
                  <p className="text-secondary-300 mb-2">Upload your government ID</p>
                  <p className="text-xs text-secondary-400 mb-4">
                    Passport, Driver's License, or National ID
                  </p>
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    className="hidden"
                    id="id-upload"
                    onChange={(e) => {
                      if (e.target.files?.[0]) {
                        handleFileUpload('idDocument', e.target.files[0]);
                      }
                    }}
                  />
                  <label htmlFor="id-upload" className="btn btn-outline btn-sm cursor-pointer">
                    Choose File
                  </label>
                </div>
              </div>

              {/* Proof of Address */}
              <div className="space-y-4">
                <h4 className="text-white font-medium">Proof of Address *</h4>
                <div className="border-2 border-dashed border-secondary-600 rounded-lg p-6 text-center hover:border-primary-500 transition-colors">
                  <FileText className="w-8 h-8 text-secondary-400 mx-auto mb-2" />
                  <p className="text-secondary-300 mb-2">Upload proof of address</p>
                  <p className="text-xs text-secondary-400 mb-4">
                    Utility bill, bank statement (max 3 months old)
                  </p>
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    className="hidden"
                    id="address-upload"
                    onChange={(e) => {
                      if (e.target.files?.[0]) {
                        handleFileUpload('proofOfAddress', e.target.files[0]);
                      }
                    }}
                  />
                  <label htmlFor="address-upload" className="btn btn-outline btn-sm cursor-pointer">
                    Choose File
                  </label>
                </div>
              </div>
            </div>

            <div className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
              <div className="flex items-start space-x-3">
                <Shield className="w-5 h-5 text-blue-400 mt-0.5" />
                <div>
                  <h4 className="text-blue-400 font-medium mb-1">Document Requirements</h4>
                  <ul className="text-sm text-secondary-300 space-y-1">
                    <li>• Documents must be clear and readable</li>
                    <li>• All four corners must be visible</li>
                    <li>• No screenshots or photocopies</li>
                    <li>• Files must be under 10MB</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}

        {currentStep === 3 && (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold text-white">Identity Verification</h3>
            
            <div className="max-w-md mx-auto text-center space-y-6">
              <div className="w-32 h-32 bg-secondary-800 rounded-full mx-auto flex items-center justify-center">
                <Camera className="w-16 h-16 text-secondary-400" />
              </div>
              
              <div>
                <h4 className="text-white font-medium mb-2">Take a Selfie</h4>
                <p className="text-secondary-300 text-sm">
                  Take a clear selfie holding your ID document next to your face
                </p>
              </div>
              
              <button className="btn btn-primary w-full">
                <Camera className="w-5 h-5 mr-2" />
                Start Camera
              </button>
              
              <div className="p-4 bg-warning-500/10 border border-warning-500/20 rounded-lg text-left">
                <div className="flex items-start space-x-3">
                  <AlertTriangle className="w-5 h-5 text-warning-400 mt-0.5" />
                  <div>
                    <h4 className="text-warning-400 font-medium mb-1">Selfie Guidelines</h4>
                    <ul className="text-sm text-secondary-300 space-y-1">
                      <li>• Look directly at the camera</li>
                      <li>• Ensure good lighting</li>
                      <li>• Hold ID document clearly visible</li>
                      <li>• Remove glasses or hats if possible</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {currentStep === 4 && (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold text-white">Financial Information</h3>
            <p className="text-secondary-300 text-sm mb-6">
              Provide your financial information for enhanced verification and higher transaction limits.
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-secondary-200 mb-2">
                  Bank Name *
                </label>
                <input
                  type="text"
                  className="input"
                  placeholder="Enter bank name"
                  value={formData.financialInfo.bankName}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    financialInfo: { ...prev.financialInfo, bankName: e.target.value }
                  }))}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-secondary-200 mb-2">
                  Account Number *
                </label>
                <input
                  type="text"
                  className="input"
                  placeholder="Enter account number"
                  value={formData.financialInfo.accountNumber}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    financialInfo: { ...prev.financialInfo, accountNumber: e.target.value }
                  }))}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-secondary-200 mb-2">
                  Account Holder Name *
                </label>
                <input
                  type="text"
                  className="input"
                  placeholder="Enter account holder name"
                  value={formData.financialInfo.accountHolderName}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    financialInfo: { ...prev.financialInfo, accountHolderName: e.target.value }
                  }))}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-secondary-200 mb-2">
                  Bank Country *
                </label>
                <select 
                  className="input"
                  value={formData.financialInfo.bankCountry}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    financialInfo: { ...prev.financialInfo, bankCountry: e.target.value }
                  }))}
                >
                  <option value="">Select country</option>
                  <option value="US">United States</option>
                  <option value="UK">United Kingdom</option>
                  <option value="CA">Canada</option>
                  <option value="AU">Australia</option>
                  <option value="DE">Germany</option>
                  <option value="FR">France</option>
                  <option value="SG">Singapore</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-secondary-200 mb-2">
                  SWIFT/BIC Code
                </label>
                <input
                  type="text"
                  className="input"
                  placeholder="Enter SWIFT code (optional)"
                  value={formData.financialInfo.swiftCode}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    financialInfo: { ...prev.financialInfo, swiftCode: e.target.value }
                  }))}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-secondary-200 mb-2">
                  Source of Funds *
                </label>
                <select 
                  className="input"
                  value={formData.financialInfo.sourceOfFunds}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    financialInfo: { ...prev.financialInfo, sourceOfFunds: e.target.value }
                  }))}
                >
                  <option value="">Select source</option>
                  <option value="salary">Salary/Employment</option>
                  <option value="business">Business Income</option>
                  <option value="investment">Investment Returns</option>
                  <option value="inheritance">Inheritance</option>
                  <option value="savings">Savings</option>
                  <option value="crypto_trading">Crypto Trading</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-secondary-200 mb-2">
                  Occupation *
                </label>
                <input
                  type="text"
                  className="input"
                  placeholder="Enter your occupation"
                  value={formData.financialInfo.occupation}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    financialInfo: { ...prev.financialInfo, occupation: e.target.value }
                  }))}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-secondary-200 mb-2">
                  Annual Income *
                </label>
                <select 
                  className="input"
                  value={formData.financialInfo.annualIncome}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    financialInfo: { ...prev.financialInfo, annualIncome: e.target.value }
                  }))}
                >
                  <option value="">Select range</option>
                  <option value="0-25000">$0 - $25,000</option>
                  <option value="25000-50000">$25,000 - $50,000</option>
                  <option value="50000-100000">$50,000 - $100,000</option>
                  <option value="100000-250000">$100,000 - $250,000</option>
                  <option value="250000-500000">$250,000 - $500,000</option>
                  <option value="500000+">$500,000+</option>
                </select>
              </div>
            </div>

            <div className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
              <div className="flex items-start space-x-3">
                <Shield className="w-5 h-5 text-blue-400 mt-0.5" />
                <div>
                  <h4 className="text-blue-400 font-medium mb-1">Security Notice</h4>
                  <p className="text-sm text-secondary-300">
                    Your financial information is encrypted and stored securely. This information is required for 
                    compliance with international financial regulations and to enable higher transaction limits.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {currentStep === 5 && (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold text-white">Review & Submit</h3>
            
            <div className="space-y-4">
              <div className="p-4 bg-secondary-800/50 rounded-lg">
                <h4 className="text-white font-medium mb-3">Personal Information</h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-secondary-300">Name:</span>
                    <span className="text-white ml-2">{formData.personalInfo.firstName} {formData.personalInfo.lastName}</span>
                  </div>
                  <div>
                    <span className="text-secondary-300">Date of Birth:</span>
                    <span className="text-white ml-2">{formData.personalInfo.dateOfBirth}</span>
                  </div>
                  <div>
                    <span className="text-secondary-300">Nationality:</span>
                    <span className="text-white ml-2">{formData.personalInfo.nationality}</span>
                  </div>
                  <div>
                    <span className="text-secondary-300">Phone:</span>
                    <span className="text-white ml-2">{formData.personalInfo.phoneNumber}</span>
                  </div>
                </div>
              </div>
              
              <div className="p-4 bg-secondary-800/50 rounded-lg">
                <h4 className="text-white font-medium mb-3">Uploaded Documents</h4>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-secondary-300">Government ID:</span>
                    <CheckCircle className="w-5 h-5 text-success-400" />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-secondary-300">Proof of Address:</span>
                    <CheckCircle className="w-5 h-5 text-success-400" />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-secondary-300">Selfie Verification:</span>
                    <CheckCircle className="w-5 h-5 text-success-400" />
                  </div>
                </div>
              </div>

              <div className="p-4 bg-secondary-800/50 rounded-lg">
                <h4 className="text-white font-medium mb-3">Financial Information</h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-secondary-300">Bank Name:</span>
                    <span className="text-white ml-2">{formData.financialInfo.bankName || 'Not provided'}</span>
                  </div>
                  <div>
                    <span className="text-secondary-300">Account Number:</span>
                    <span className="text-white ml-2">
                      {formData.financialInfo.accountNumber ? '••••' + formData.financialInfo.accountNumber.slice(-4) : 'Not provided'}
                    </span>
                  </div>
                  <div>
                    <span className="text-secondary-300">Source of Funds:</span>
                    <span className="text-white ml-2 capitalize">
                      {formData.financialInfo.sourceOfFunds.replace('_', ' ') || 'Not provided'}
                    </span>
                  </div>
                  <div>
                    <span className="text-secondary-300">Annual Income:</span>
                    <span className="text-white ml-2">{formData.financialInfo.annualIncome || 'Not provided'}</span>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="p-4 bg-primary-500/10 border border-primary-500/20 rounded-lg">
              <div className="flex items-start space-x-3">
                <Shield className="w-5 h-5 text-primary-400 mt-0.5" />
                <div>
                  <h4 className="text-primary-400 font-medium mb-1">Privacy & Security</h4>
                  <p className="text-sm text-secondary-300">
                    Your personal information is encrypted and stored securely. We comply with international 
                    data protection regulations and will only use your data for verification purposes.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="flex justify-between pt-6 border-t border-secondary-700">
          <button 
            onClick={() => setCurrentStep(Math.max(1, currentStep - 1))}
            className="btn btn-outline"
            disabled={currentStep === 1}
          >
            Previous
          </button>
          
          {currentStep < kycSteps.length ? (
            <button 
              onClick={() => setCurrentStep(Math.min(kycSteps.length, currentStep + 1))}
              className="btn btn-primary"
            >
              Next Step
            </button>
          ) : (
            <button 
              onClick={() => setKycStatus('pending')}
              className="btn btn-primary"
            >
              Submit Application
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl font-bold text-white mb-2">KYC Verification</h1>
          <p className="text-secondary-300">
            Complete your identity verification to unlock all platform features
          </p>
        </div>

        {/* KYC Benefits */}
        {kycStatus === 'not_started' && (
          <div className="card p-6">
            <h2 className="text-xl font-semibold text-white mb-4">Why Complete KYC?</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="w-12 h-12 bg-success-500/20 rounded-full flex items-center justify-center mx-auto mb-3">
                  <DollarSign className="w-6 h-6 text-success-400" />
                </div>
                <h3 className="text-white font-medium mb-2">Higher Limits</h3>
                <p className="text-sm text-secondary-300">Increase withdrawal limits up to $50,000/day</p>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 bg-primary-500/20 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Shield className="w-6 h-6 text-primary-400" />
                </div>
                <h3 className="text-white font-medium mb-2">Enhanced Security</h3>
                <p className="text-sm text-secondary-300">Protect your account with verified identity</p>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 bg-warning-500/20 rounded-full flex items-center justify-center mx-auto mb-3">
                  <CheckCircle className="w-6 h-6 text-warning-400" />
                </div>
                <h3 className="text-white font-medium mb-2">Full Access</h3>
                <p className="text-sm text-secondary-300">Unlock mining rewards and referral payouts</p>
              </div>
            </div>
          </div>
        )}

        {/* Main Content */}
        {renderKycStatus()}
      </div>
    </div>
  );
}
