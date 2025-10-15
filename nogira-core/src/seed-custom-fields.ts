import prisma from './prisma.js';

type FieldDefinitionSeed = {
  key: string;
  name: string;
  type: string;
  uiHint: string;
  isSystem: boolean;
  isEditable: boolean;
  settings: any;
  description?: string;
  options?: Array<{
    key: string;
    label: string;
    color?: string;
    orderIndex: number;
  }>;
};

const customFields: FieldDefinitionSeed[] = [
  // ========== UNIVERSAL CUSTOM FIELDS (5) ==========
  {
    key: 'PRIORITY',
    name: 'Priority',
    type: 'SINGLE_SELECT',
    uiHint: 'DROPDOWN',
    isSystem: true, // Cannot delete, but can hide
    isEditable: true,
    settings: {},
    description: 'Importance or urgency level',
    options: [
      { key: 'HIGHEST', label: 'Highest', color: '#B42318', orderIndex: 0 },
      { key: 'HIGH', label: 'High', color: '#F97316', orderIndex: 1 },
      { key: 'MEDIUM', label: 'Medium', color: '#EAB308', orderIndex: 2 },
      { key: 'LOW', label: 'Low', color: '#3B82F6', orderIndex: 3 },
      { key: 'LOWEST', label: 'Lowest', color: '#9CA3AF', orderIndex: 4 },
    ],
  },
  {
    key: 'LABELS',
    name: 'Labels',
    type: 'MULTI_SELECT',
    uiHint: 'TAGS',
    isSystem: true,
    isEditable: true,
    settings: {},
    description: 'Free-text tags for categorization',
    options: [], // TODO: Implement tag creation UI
  },
  {
    key: 'DUE_DATE',
    name: 'Due Date',
    type: 'DATE',
    uiHint: 'DROPDOWN',
    isSystem: true,
    isEditable: true,
    settings: {},
    description: 'Deadline for completion',
  },
  {
    key: 'START_DATE',
    name: 'Start Date',
    type: 'DATE',
    uiHint: 'DROPDOWN',
    isSystem: true,
    isEditable: true,
    settings: {},
    description: 'Work start date',
  },
  {
    key: 'RESOLUTION',
    name: 'Resolution',
    type: 'SINGLE_SELECT',
    uiHint: 'DROPDOWN',
    isSystem: true,
    isEditable: true,
    settings: {},
    description: 'Outcome after closure',
    options: [
      { key: 'FIXED', label: 'Fixed', orderIndex: 0 },
      { key: 'WONT_FIX', label: "Won't Fix", orderIndex: 1 },
      { key: 'DUPLICATE', label: 'Duplicate', orderIndex: 2 },
      { key: 'CANNOT_REPRODUCE', label: 'Cannot Reproduce', orderIndex: 3 },
      { key: 'DONE', label: 'Done', orderIndex: 4 },
    ],
  },

  // ========== SOFTWARE DEVELOPMENT FIELDS (6) ==========
  {
    key: 'STORY_POINTS',
    name: 'Story Points',
    type: 'NUMBER',
    uiHint: 'INPUT',
    isSystem: false,
    isEditable: true,
    settings: { min: 0, max: 100, allowDecimal: false },
    description: 'Effort estimation for agile teams',
  },
  {
    key: 'SPRINT',
    name: 'Sprint',
    type: 'SINGLE_SELECT',
    uiHint: 'DROPDOWN',
    isSystem: false,
    isEditable: true,
    settings: {},
    description: 'Sprint or iteration assignment',
    options: [], // Populated by workspace sprint management
  },
  {
    key: 'FIX_VERSION',
    name: 'Fix Version',
    type: 'MULTI_SELECT',
    uiHint: 'TAGS',
    isSystem: false,
    isEditable: true,
    settings: {},
    description: 'Target release version',
    options: [
      { key: 'V1_0', label: 'v1.0', orderIndex: 0 },
      { key: 'V1_1', label: 'v1.1', orderIndex: 1 },
      { key: 'V2_0', label: 'v2.0', orderIndex: 2 },
      { key: 'Q1_RELEASE', label: 'Q1 Release', orderIndex: 3 },
      { key: 'Q2_RELEASE', label: 'Q2 Release', orderIndex: 4 },
      { key: 'Q3_RELEASE', label: 'Q3 Release', orderIndex: 5 },
      { key: 'Q4_RELEASE', label: 'Q4 Release', orderIndex: 6 },
    ],
  },
  {
    key: 'COMPONENT',
    name: 'Component',
    type: 'MULTI_SELECT',
    uiHint: 'CHECKBOXES',
    isSystem: false,
    isEditable: true,
    settings: {},
    description: 'Logical subsystem or team',
    options: [
      { key: 'FRONTEND', label: 'Frontend', orderIndex: 0 },
      { key: 'BACKEND', label: 'Backend', orderIndex: 1 },
      { key: 'API', label: 'API', orderIndex: 2 },
      { key: 'DATABASE', label: 'Database', orderIndex: 3 },
      { key: 'UI_UX', label: 'UI/UX', orderIndex: 4 },
      { key: 'DEVOPS', label: 'DevOps', orderIndex: 5 },
      { key: 'TESTING', label: 'Testing', orderIndex: 6 },
    ],
  },
  {
    key: 'ENVIRONMENT',
    name: 'Environment',
    type: 'SINGLE_SELECT',
    uiHint: 'DROPDOWN',
    isSystem: false,
    isEditable: true,
    settings: {},
    description: 'Context where issue occurs',
    options: [
      { key: 'DEVELOPMENT', label: 'Development', orderIndex: 0 },
      { key: 'STAGING', label: 'Staging', orderIndex: 1 },
      { key: 'PRODUCTION', label: 'Production', orderIndex: 2 },
    ],
  },
  {
    key: 'ACCEPTANCE_CRITERIA',
    name: 'Acceptance Criteria',
    type: 'MARKDOWN',
    uiHint: 'MARKDOWN',
    isSystem: false,
    isEditable: true,
    settings: { maxLength: 5000 },
    description: 'Defines completion requirements',
  },

  // ========== SERVICE DESK FIELDS (7) ==========
  {
    key: 'REQUEST_TYPE',
    name: 'Request Type',
    type: 'SINGLE_SELECT',
    uiHint: 'DROPDOWN',
    isSystem: false,
    isEditable: true,
    settings: {},
    description: 'Category of service request',
    options: [
      { key: 'INCIDENT', label: 'Incident', orderIndex: 0 },
      { key: 'SERVICE_REQUEST', label: 'Service Request', orderIndex: 1 },
      { key: 'ACCESS_REQUEST', label: 'Access Request', orderIndex: 2 },
      { key: 'GENERAL_INQUIRY', label: 'General Inquiry', orderIndex: 3 },
    ],
  },
  {
    key: 'IMPACT',
    name: 'Impact',
    type: 'SINGLE_SELECT',
    uiHint: 'DROPDOWN',
    isSystem: false,
    isEditable: true,
    settings: {},
    description: 'Scope of impact on business',
    options: [
      { key: 'HIGH', label: 'High', color: '#B42318', orderIndex: 0 },
      { key: 'MEDIUM', label: 'Medium', color: '#EAB308', orderIndex: 1 },
      { key: 'LOW', label: 'Low', color: '#10B981', orderIndex: 2 },
    ],
  },
  {
    key: 'URGENCY',
    name: 'Urgency',
    type: 'SINGLE_SELECT',
    uiHint: 'DROPDOWN',
    isSystem: false,
    isEditable: true,
    settings: {},
    description: 'Required response speed',
    options: [
      { key: 'CRITICAL', label: 'Critical', color: '#B42318', orderIndex: 0 },
      { key: 'HIGH', label: 'High', color: '#F97316', orderIndex: 1 },
      { key: 'MEDIUM', label: 'Medium', color: '#EAB308', orderIndex: 2 },
      { key: 'LOW', label: 'Low', color: '#10B981', orderIndex: 3 },
    ],
  },
  {
    key: 'AFFECTED_SERVICE',
    name: 'Affected Service',
    type: 'SINGLE_SELECT',
    uiHint: 'DROPDOWN',
    isSystem: false,
    isEditable: true,
    settings: {},
    description: 'Impacted service or system',
    options: [
      { key: 'EMAIL', label: 'Email', orderIndex: 0 },
      { key: 'VPN', label: 'VPN', orderIndex: 1 },
      { key: 'CRM', label: 'CRM', orderIndex: 2 },
      { key: 'PAYROLL', label: 'Payroll', orderIndex: 3 },
      { key: 'NETWORK', label: 'Network', orderIndex: 4 },
      { key: 'HARDWARE', label: 'Hardware', orderIndex: 5 },
    ],
  },
  {
    key: 'CUSTOMER',
    name: 'Customer',
    type: 'USER_SINGLE',
    uiHint: 'DROPDOWN',
    isSystem: false,
    isEditable: true,
    settings: {},
    description: 'External or internal requester',
  },
  {
    key: 'ROOT_CAUSE',
    name: 'Root Cause',
    type: 'TEXTAREA',
    uiHint: 'TEXTAREA',
    isSystem: false,
    isEditable: true,
    settings: { maxLength: 2000 },
    description: 'Identified problem origin',
  },
  {
    key: 'SLA_TARGET',
    name: 'SLA Target',
    type: 'DATETIME',
    uiHint: 'DROPDOWN',
    isSystem: false,
    isEditable: true,
    settings: {},
    description: 'Service level agreement deadline',
  },

  // ========== GENERIC/PROJECT FIELDS (5) ==========
  {
    key: 'OWNER',
    name: 'Owner',
    type: 'USER_SINGLE',
    uiHint: 'DROPDOWN',
    isSystem: false,
    isEditable: true,
    settings: {},
    description: 'Accountable project owner',
  },
  {
    key: 'PROGRESS',
    name: 'Progress',
    type: 'NUMBER',
    uiHint: 'INPUT',
    isSystem: false,
    isEditable: true,
    settings: { min: 0, max: 100, allowDecimal: false, suffix: '%' },
    description: 'Completion percentage',
  },
  {
    key: 'BUDGET',
    name: 'Budget',
    type: 'NUMBER',
    uiHint: 'INPUT',
    isSystem: false,
    isEditable: true,
    settings: { min: 0, allowDecimal: true, prefix: '£' },
    description: 'Estimated or actual cost',
  },
  {
    key: 'RISK_LEVEL',
    name: 'Risk Level',
    type: 'SINGLE_SELECT',
    uiHint: 'DROPDOWN',
    isSystem: false,
    isEditable: true,
    settings: {},
    description: 'Risk severity assessment',
    options: [
      { key: 'LOW', label: 'Low', color: '#10B981', orderIndex: 0 },
      { key: 'MEDIUM', label: 'Medium', color: '#EAB308', orderIndex: 1 },
      { key: 'HIGH', label: 'High', color: '#F97316', orderIndex: 2 },
      { key: 'CRITICAL', label: 'Critical', color: '#B42318', orderIndex: 3 },
    ],
  },
  {
    key: 'DEPENDENCIES',
    name: 'Dependencies',
    type: 'TEXTAREA',
    uiHint: 'TEXTAREA',
    isSystem: false,
    isEditable: true,
    settings: { maxLength: 2000 },
    description: 'Related or blocking activities',
  },
];

export async function seedCustomFields() {
  console.log('🌱 Seeding custom fields...');

  for (const fieldDef of customFields) {
    // Check if field already exists
    const existing = await prisma.fieldDefinition.findUnique({
      where: { key: fieldDef.key },
    });

    if (existing) {
      console.log(`  → Field already exists: ${fieldDef.name}`);
      continue;
    }

    // Create field
    const field = await prisma.fieldDefinition.create({
      data: {
        key: fieldDef.key,
        name: fieldDef.name,
        type: fieldDef.type as any,
        uiHint: fieldDef.uiHint as any,
        isSystem: fieldDef.isSystem,
        isEditable: fieldDef.isEditable,
        settings: fieldDef.settings,
      },
    });

    // Create options if provided
    if (fieldDef.options && fieldDef.options.length > 0) {
      for (const option of fieldDef.options) {
        await prisma.fieldOption.create({
          data: {
            fieldId: field.id,
            key: option.key,
            label: option.label,
            color: option.color || null,
            orderIndex: option.orderIndex,
          },
        });
      }
      console.log(`  ✓ Created field: ${fieldDef.name} (${fieldDef.options.length} options)`);
    } else {
      console.log(`  ✓ Created field: ${fieldDef.name}`);
    }
  }

  console.log(`✅ Seeded ${customFields.length} custom fields`);
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seedCustomFields()
    .then(() => {
      console.log('✅ Seed completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Seed failed:', error);
      process.exit(1);
    });
}

