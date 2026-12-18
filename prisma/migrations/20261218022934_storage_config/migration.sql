-- CreateTable
CREATE TABLE "storage_config" (
    "id" TEXT NOT NULL,
    "storageType" TEXT NOT NULL DEFAULT 'local',
    "rootPath" TEXT NOT NULL,
    "host" TEXT,
    "port" INTEGER,
    "share" TEXT,
    "username" TEXT,
    "ciphertext" TEXT,
    "iv" TEXT,
    "authTag" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "storage_config_pkey" PRIMARY KEY ("id")
);
