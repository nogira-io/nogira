type LastActivity = {
  workspaceId: string;
  activityTypeId: string;
  timestamp: number;
};

const STORAGE_KEY = 'nogira_last_activity';

/**
 * Save the last created activity to localStorage
 */
export const saveLastActivity = (workspaceId: string, activityTypeId: string): void => {
  try {
    const data: LastActivity = {
      workspaceId,
      activityTypeId,
      timestamp: Date.now()
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.error('Failed to save last activity:', error);
  }
};

/**
 * Get the last created activity from localStorage
 */
export const getLastActivity = (): LastActivity | null => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return null;
    
    const parsed = JSON.parse(stored) as LastActivity;
    return parsed;
  } catch (error) {
    console.error('Failed to get last activity:', error);
    return null;
  }
};

/**
 * Clear the last activity from localStorage
 */
export const clearLastActivity = (): void => {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.error('Failed to clear last activity:', error);
  }
};

