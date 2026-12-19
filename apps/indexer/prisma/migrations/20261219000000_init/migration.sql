-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "Cast" (
    "tokenId" BIGINT NOT NULL,
    "mould" SMALLINT NOT NULL,
    "caster" CHAR(42) NOT NULL,
    "owner" CHAR(42) NOT NULL,
    "castAt" TIMESTAMP(3) NOT NULL,
    "blockNumber" BIGINT NOT NULL,
    "blockHash" CHAR(66) NOT NULL,
    "txHash" CHAR(66) NOT NULL,
    "logIndex" INTEGER NOT NULL,

    CONSTRAINT "Cast_pkey" PRIMARY KEY ("tokenId")
);

-- CreateTable
CREATE TABLE "Transfer" (
    "blockNumber" BIGINT NOT NULL,
    "logIndex" INTEGER NOT NULL,
    "tokenId" BIGINT NOT NULL,
    "from" CHAR(42) NOT NULL,
    "to" CHAR(42) NOT NULL,
    "txHash" CHAR(66) NOT NULL,

    CONSTRAINT "Transfer_pkey" PRIMARY KEY ("blockNumber","logIndex")
);

-- CreateTable
CREATE TABLE "BlockHeader" (
    "number" BIGINT NOT NULL,
    "hash" CHAR(66) NOT NULL,
    "parentHash" CHAR(66) NOT NULL,

    CONSTRAINT "BlockHeader_pkey" PRIMARY KEY ("number")
);

-- CreateIndex
CREATE INDEX "Cast_caster_idx" ON "Cast"("caster");

-- CreateIndex
CREATE INDEX "Cast_owner_idx" ON "Cast"("owner");

-- CreateIndex
CREATE INDEX "Cast_blockNumber_idx" ON "Cast"("blockNumber");

-- CreateIndex
CREATE INDEX "Transfer_tokenId_blockNumber_logIndex_idx" ON "Transfer"("tokenId", "blockNumber" DESC, "logIndex" DESC);

-- AddForeignKey
ALTER TABLE "Transfer" ADD CONSTRAINT "Transfer_tokenId_fkey" FOREIGN KEY ("tokenId") REFERENCES "Cast"("tokenId") ON DELETE CASCADE ON UPDATE CASCADE;
