import prisma from '../prisma.js';
import { getWorkspaceTemplate } from '../config/workspace-templates.js';

export interface ClonedSchemes {
  activityTypeSchemeId: string;
  fieldSchemeId: string;
  screenSchemeId: string;
  flowSchemaId: string;
}

export async function cloneWorkspaceSchemes(
  workspaceId: string,
  workspaceType: string,
  workspaceKey: string
): Promise<ClonedSchemes> {
  const template = getWorkspaceTemplate(workspaceType);
  
  if (!template) {
    throw new Error(`No template found for workspace type: ${workspaceType}`);
  }

  console.log(`🔄 Cloning schemes for workspace ${workspaceKey} (${workspaceType})...`);

  // Clone Activity Type Scheme
  const activityTypeSchemeId = await cloneActivityTypeScheme(
    template.activityTypeScheme,
    workspaceKey
  );

  // Clone Field Scheme
  const fieldSchemeId = await cloneFieldScheme(
    template.fieldScheme,
    workspaceKey
  );

  // Clone Screens first (needed for screen scheme)
  const screenMap = await cloneScreens(template.screenScheme, workspaceKey);

  // Clone Screen Scheme
  const screenSchemeId = await cloneScreenScheme(
    template.screenScheme,
    workspaceKey,
    activityTypeSchemeId,
    fieldSchemeId,
    screenMap
  );

  // Clone Activity Flows
  const flowMap = await cloneActivityFlows(template.flowSchema, workspaceKey);

  // Clone Flow Schema
  const flowSchemaId = await cloneFlowSchema(
    template.flowSchema,
    workspaceKey,
    activityTypeSchemeId,
    flowMap
  );

  console.log(`✅ All schemes cloned for workspace ${workspaceKey}`);

  return {
    activityTypeSchemeId,
    fieldSchemeId,
    screenSchemeId,
    flowSchemaId
  };
}

async function cloneActivityTypeScheme(
  sourceSchemeName: string,
  workspaceKey: string
): Promise<string> {
  console.log(`  → Cloning Activity Type Scheme: ${sourceSchemeName}`);

  const source = await prisma.activityTypeScheme.findUnique({
    where: { name: sourceSchemeName },
    include: {
      levels: {
        include: {
          assignments: {
            include: {
              type: true
            }
          }
        }
      }
    }
  });

  if (!source) {
    throw new Error(`Source Activity Type Scheme not found: ${sourceSchemeName}`);
  }

  const newName = `${workspaceKey}: ${source.name.replace('DEFAULT: ', '')}`;

  // Create the scheme
  const cloned = await prisma.activityTypeScheme.create({
    data: {
      name: newName,
      description: source.description,
      maxLevels: source.maxLevels,
      isDefault: false
    }
  });

  // Clone all levels and their assignments
  for (const level of source.levels) {
    const clonedLevel = await prisma.activityTypeSchemeLevel.create({
      data: {
        schemeId: cloned.id,
        level: level.level
      }
    });

    // Clone assignments for this level
    for (const assignment of level.assignments) {
      await prisma.activityTypeSchemeAssignment.create({
        data: {
          schemeLevelId: clonedLevel.id,
          typeId: assignment.typeId,
          orderIndex: assignment.orderIndex
        }
      });
    }
  }

  console.log(`  ✓ Cloned Activity Type Scheme: ${newName}`);
  return cloned.id;
}

async function cloneFieldScheme(
  sourceSchemeName: string,
  workspaceKey: string
): Promise<string> {
  console.log(`  → Cloning Field Scheme: ${sourceSchemeName}`);

  const source = await prisma.fieldScheme.findUnique({
    where: { name: sourceSchemeName },
    include: {
      fields: {
        include: {
          field: true
        }
      }
    }
  });

  if (!source) {
    throw new Error(`Source Field Scheme not found: ${sourceSchemeName}`);
  }

  const newName = `${workspaceKey}: ${source.name.replace('DEFAULT: ', '')}`;

  // Create the scheme
  const cloned = await prisma.fieldScheme.create({
    data: {
      name: newName,
      description: source.description
    }
  });

  // Clone all field assignments (field definitions are reused)
  for (const fieldAssignment of source.fields) {
    await prisma.fieldSchemeField.create({
      data: {
        fieldSchemeId: cloned.id,
        fieldId: fieldAssignment.fieldId,
        required: fieldAssignment.required,
        hidden: fieldAssignment.hidden,
        orderIndex: fieldAssignment.orderIndex
      }
    });
  }

  console.log(`  ✓ Cloned Field Scheme: ${newName}`);
  return cloned.id;
}

async function cloneScreens(
  sourceScreenSchemeName: string,
  workspaceKey: string
): Promise<Map<string, string>> {
  console.log(`  → Finding screens to clone from: ${sourceScreenSchemeName}`);

  const sourceScheme = await prisma.screenScheme.findUnique({
    where: { name: sourceScreenSchemeName },
    include: {
      assignments: {
        include: {
          screen: {
            include: {
              fields: {
                include: {
                  field: true,
                  layoutSettings: true
                }
              }
            }
          }
        }
      }
    }
  });

  if (!sourceScheme) {
    throw new Error(`Source Screen Scheme not found: ${sourceScreenSchemeName}`);
  }

  const screenMap = new Map<string, string>(); // oldId → newId
  const uniqueScreens = new Map(); // screenId → screen

  // Collect unique screens from all assignments
  for (const assignment of sourceScheme.assignments) {
    if (!uniqueScreens.has(assignment.screen.id)) {
      uniqueScreens.set(assignment.screen.id, assignment.screen);
    }
  }

  console.log(`  → Cloning ${uniqueScreens.size} unique screen(s)`);

  // Clone each unique screen
  for (const [screenId, screen] of uniqueScreens) {
    const newName = `${workspaceKey}: ${screen.name.replace('DEFAULT: ', '')}`;

    const clonedScreen = await prisma.screen.create({
      data: {
        name: newName,
        screenType: screen.screenType,
        description: screen.description
      }
    });

    screenMap.set(screenId, clonedScreen.id);

    // Clone all screen fields
    for (const screenField of screen.fields) {
      const clonedField = await prisma.screenField.create({
        data: {
          screenId: clonedScreen.id,
          fieldId: screenField.fieldId,
          orderIndex: screenField.orderIndex,
          required: screenField.required,
          isLocked: screenField.isLocked
        }
      });

      // Clone layout settings if they exist
      if (screenField.layoutSettings) {
        await prisma.screenFieldLayoutSettings.create({
          data: {
            screenFieldId: clonedField.id,
            creationDefaultValue: screenField.layoutSettings.creationDefaultValue,
            creationRequiredTo: screenField.layoutSettings.creationRequiredTo,
            creationHideTo: screenField.layoutSettings.creationHideTo,
            viewHideTo: screenField.layoutSettings.viewHideTo,
            viewEditableBy: screenField.layoutSettings.viewEditableBy
          }
        });
      }
    }

    console.log(`  ✓ Cloned screen: ${newName}`);
  }

  return screenMap;
}

async function cloneScreenScheme(
  sourceSchemeName: string,
  workspaceKey: string,
  activityTypeSchemeId: string,
  fieldSchemeId: string,
  screenMap: Map<string, string>
): Promise<string> {
  console.log(`  → Cloning Screen Scheme: ${sourceSchemeName}`);

  const source = await prisma.screenScheme.findUnique({
    where: { name: sourceSchemeName },
    include: {
      assignments: true
    }
  });

  if (!source) {
    throw new Error(`Source Screen Scheme not found: ${sourceSchemeName}`);
  }

  const newName = `${workspaceKey}: ${source.name.replace('DEFAULT: ', '')}`;

  // Create the scheme
  const cloned = await prisma.screenScheme.create({
    data: {
      name: newName,
      description: source.description,
      activityTypeSchemeId,
      fieldSchemeId
    }
  });

  // Clone all screen assignments
  for (const assignment of source.assignments) {
    const newScreenId = screenMap.get(assignment.screenId);
    if (!newScreenId) {
      console.warn(`  ⚠️  Screen ${assignment.screenId} not found in cloned screens map`);
      continue;
    }

    await prisma.screenAssignment.create({
      data: {
        screenSchemeId: cloned.id,
        activityTypeId: assignment.activityTypeId,
        screenId: newScreenId
      }
    });
  }

  console.log(`  ✓ Cloned Screen Scheme: ${newName}`);
  return cloned.id;
}

async function cloneActivityFlows(
  sourceFlowSchemaName: string,
  workspaceKey: string
): Promise<Map<string, string>> {
  console.log(`  → Finding flows to clone from: ${sourceFlowSchemaName}`);

  const sourceSchema = await prisma.activityFlowSchema.findUnique({
    where: { name: sourceFlowSchemaName },
    include: {
      assignments: {
        include: {
          flow: {
            include: {
              versions: {
                where: {
                  status: 'PUBLISHED'
                },
                include: {
                  nodes: true,
                  transitions: true
                },
                orderBy: {
                  versionNumber: 'desc'
                },
                take: 1 // Get only latest published version
              }
            }
          }
        }
      }
    }
  });

  if (!sourceSchema) {
    throw new Error(`Source Flow Schema not found: ${sourceFlowSchemaName}`);
  }

  const flowMap = new Map<string, string>(); // oldId → newId
  const uniqueFlows = new Map(); // flowId → flow

  // Collect unique flows from all assignments
  for (const assignment of sourceSchema.assignments) {
    if (!uniqueFlows.has(assignment.flow.id)) {
      uniqueFlows.set(assignment.flow.id, assignment.flow);
    }
  }

  console.log(`  → Cloning ${uniqueFlows.size} unique flow(s)`);

  // Clone each unique flow
  for (const [flowId, flow] of uniqueFlows) {
    const newName = `${workspaceKey}: ${flow.name.replace('DEFAULT: ', '')}`;

    // Create the flow
    const clonedFlow = await prisma.activityFlow.create({
      data: {
        name: newName,
        description: flow.description,
        latestPublishedVersionNumber: 0, // Will be updated after cloning version
        currentDraftVersionId: null // Will be set after creating v0
      }
    });

    flowMap.set(flowId, clonedFlow.id);

    // Clone the latest published version
    if (flow.versions && flow.versions.length > 0) {
      const sourceVersion = flow.versions[0];
      const clonedVersion = await prisma.activityFlowVersion.create({
        data: {
          flowId: clonedFlow.id,
          versionNumber: 1, // First version for cloned flow
          status: 'PUBLISHED',
          definitionJson: sourceVersion.definitionJson,
          publishedByUserId: null,
          lastEditedByUserId: null,
          publishedAt: new Date()
        }
      });

      // Create v0 DRAFT version (clone of v1)
      const v0 = await prisma.activityFlowVersion.create({
        data: {
          flowId: clonedFlow.id,
          versionNumber: 0,
          status: 'DRAFT',
        }
      });

      // Clone nodes to v0
      const v0NodeIdMap = new Map<string, string>();
      for (const node of sourceVersion.nodes) {
        const clonedNode = await prisma.activityFlowNodeVersion.create({
          data: {
            flowVersionId: v0.id,
            statusId: node.statusId,
            isInitial: node.isInitial,
            label: node.label,
            description: node.description,
            posX: node.posX,
            posY: node.posY
          }
        });
        v0NodeIdMap.set(node.id, clonedNode.id);
      }

      // Clone transitions to v0
      for (const transition of sourceVersion.transitions) {
        const newFromNodeId = v0NodeIdMap.get(transition.fromNodeId);
        const newToNodeId = v0NodeIdMap.get(transition.toNodeId);

        if (!newFromNodeId || !newToNodeId) {
          console.warn(`  ⚠️  Node mapping not found for transition in v0`);
          continue;
        }

        await prisma.activityFlowTransitionVersion.create({
          data: {
            flowVersionId: v0.id,
            fromNodeId: newFromNodeId,
            toNodeId: newToNodeId,
            fromPort: transition.fromPort,
            toPort: transition.toPort,
            label: transition.label,
            style: transition.style
          }
        });
      }

      // Update flow with version info
      await prisma.activityFlow.update({
        where: { id: clonedFlow.id },
        data: {
          latestPublishedVersionNumber: 1,
          latestPublishedVersionId: clonedVersion.id,
          currentDraftVersionId: v0.id
        }
      });

      // Clone nodes to v1 (published version)
      const v1NodeIdMap = new Map<string, string>(); // oldId → newId
      for (const node of sourceVersion.nodes) {
        const clonedNode = await prisma.activityFlowNodeVersion.create({
          data: {
            flowVersionId: clonedVersion.id,
            statusId: node.statusId,
            isInitial: node.isInitial,
            label: node.label,
            description: node.description,
            posX: node.posX,
            posY: node.posY
          }
        });
        v1NodeIdMap.set(node.id, clonedNode.id);
      }

      // Clone transitions to v1 (published version)
      for (const transition of sourceVersion.transitions) {
        const newFromNodeId = v1NodeIdMap.get(transition.fromNodeId);
        const newToNodeId = v1NodeIdMap.get(transition.toNodeId);

        if (!newFromNodeId || !newToNodeId) {
          console.warn(`  ⚠️  Node mapping not found for transition in v1`);
          continue;
        }

        await prisma.activityFlowTransitionVersion.create({
          data: {
            flowVersionId: clonedVersion.id,
            fromNodeId: newFromNodeId,
            toNodeId: newToNodeId,
            fromPort: transition.fromPort,
            toPort: transition.toPort,
            label: transition.label,
            style: transition.style
          }
        });
      }

      console.log(`  ✓ Cloned flow: ${newName} (v1 published + v0 draft, ${sourceVersion.nodes.length} nodes, ${sourceVersion.transitions.length} transitions)`);
    }
  }

  return flowMap;
}

async function cloneFlowSchema(
  sourceSchemaName: string,
  workspaceKey: string,
  activityTypeSchemeId: string,
  flowMap: Map<string, string>
): Promise<string> {
  console.log(`  → Cloning Flow Schema: ${sourceSchemaName}`);

  const source = await prisma.activityFlowSchema.findUnique({
    where: { name: sourceSchemaName },
    include: {
      assignments: true
    }
  });

  if (!source) {
    throw new Error(`Source Flow Schema not found: ${sourceSchemaName}`);
  }

  const newName = `${workspaceKey}: ${source.name.replace('DEFAULT: ', '')}`;

  // Create the schema
  const cloned = await prisma.activityFlowSchema.create({
    data: {
      name: newName,
      description: source.description,
      activityTypeSchemeId,
      isDefault: false
    }
  });

  // Clone all flow assignments
  for (const assignment of source.assignments) {
    const newFlowId = flowMap.get(assignment.flowId);
    if (!newFlowId) {
      console.warn(`  ⚠️  Flow ${assignment.flowId} not found in cloned flows map`);
      continue;
    }

    await prisma.activityFlowAssignment.create({
      data: {
        flowSchemaId: cloned.id,
        activityTypeId: assignment.activityTypeId,
        flowId: newFlowId,
        pinnedVersionNumber: null // Use latest by default
      }
    });
  }

  console.log(`  ✓ Cloned Flow Schema: ${newName}`);
  return cloned.id;
}

