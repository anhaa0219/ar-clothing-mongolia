"""Shared constants. Region ids match src/lib/garments/categories.ts (REGION)."""

NONE = 0
TORSO = 1
LEFT_SLEEVE = 2
RIGHT_SLEEVE = 3
LEFT_LEG = 4
RIGHT_LEG = 5
SKIRT = 6
SHOE = 7

FASHION_SLEEVE = 32  # sleeve label of sayeed99/segformer-b2-fashion
REGION_PNG_STEP = 36  # parts.png pixel value = region id * 36

BAND = 0.03  # bottom/top band used for hem and waist corners
TOP_BAND = 0.05  # top band used for shoulders when there are no sleeves
HEM_INSET = 0.2  # move hem corners toward the centre (body points sit inside the outline)
ARM_TO_TORSO = 1.1  # a full arm is about 1.1 x torso height
LEG_TO_WAIST = 2.2  # a full leg is about 2.2 x waist width
MIN_SLEEVE_FRACTION = 0.005  # sleeve blobs under 0.5% of the garment are noise
SEAM_SHOULDER = 0.25  # shoulder point: this far down the armhole seam (the body's shoulder sits near its top)
