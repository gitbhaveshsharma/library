/**
 * Library and Branch Validation Exports
 * Central export point for library and branch validation schemas
 */

// Library validations - explicit exports to avoid conflicts
export {
  subscriptionPlanSchema,
  timezoneSchema,
  urlSchema,
  libraryCreateSchema,
  libraryUpdateSchema,
  librarySearchSchema,
  subscriptionPlanUpdateSchema,
  libraryStatusUpdateSchema,
  libraryFilterSchema,
  librarySortSchema,
  librarySetupSchema,
  libraryBulkUpdateSchema,
  libraryBulkStatusUpdateSchema,
  validateLibraryData,
  validateLibraryField,
  getLibraryFieldError,
  validateLibraryFormData,
  emailSchema as libraryEmailSchema,
  phoneSchema as libraryPhoneSchema,
} from './library.validations'

export type {
  LibraryCreateData,
  LibraryUpdateData,
  LibrarySearchData,
  SubscriptionPlanUpdateData,
  LibraryStatusUpdateData,
  LibraryFilterData,
  LibrarySortData,
  LibrarySetupData,
  LibraryBulkUpdateData,
  LibraryBulkStatusUpdateData,
} from './library.validations'

// Branch validations - explicit exports to avoid conflicts
export {
  dayOfWeekSchema,
  timeSchema,
  coordinatesSchema,
  operatingHoursSchema,
  branchStatusSchema,
  branchCreateSchema,
  branchUpdateSchema,
  addStudentToBranchSchema,
  removeStudentFromBranchSchema,
  qrCodeGenerateSchema,
  qrCodeJoinSchema,
  branchSearchSchema,
  branchLocationSearchSchema,
  branchFilterSchema,
  branchSortSchema,
  operatingHoursUpdateSchema,
  branchCapacityUpdateSchema,
  branchStatusUpdateSchema,
  branchBulkUpdateSchema,
  branchBulkStatusUpdateSchema,
  branchBulkCapacityUpdateSchema,
  studentBulkAddSchema,
  studentBulkRemoveSchema,
  validateBranchData,
  validateBranchField,
  getBranchFieldError,
  validateBranchFormData,
  validateQRCodeFormat,
  validateDayOperatingHours,
  emailSchema as branchEmailSchema,
  phoneSchema as branchPhoneSchema,
} from './branch.validations'

export type {
  BranchCreateData,
  BranchUpdateData,
  AddStudentToBranchData,
  RemoveStudentFromBranchData,
  QRCodeGenerateData,
  QRCodeJoinData,
  BranchSearchData,
  BranchLocationSearchData,
  BranchFilterData,
  BranchSortData,
  OperatingHoursUpdateData,
  BranchCapacityUpdateData,
  BranchStatusUpdateData,
  BranchBulkUpdateData,
  StudentBulkAddData,
  StudentBulkRemoveData,
} from './branch.validations'