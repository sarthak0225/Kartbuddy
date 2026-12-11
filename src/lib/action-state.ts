export type ActionState = {
  error: string | null;
  success: string | null;
};

export const emptyActionState: ActionState = {
  error: null,
  success: null,
};

export type SuperActionState = {
  error: string | null;
  success: string | null;
};

export const emptySuperActionState: SuperActionState = {
  error: null,
  success: null,
};
