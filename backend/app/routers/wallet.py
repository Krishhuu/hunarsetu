"""Wallet and ledger endpoints."""

from fastapi import APIRouter, Depends, Path
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas import LedgerEntryOut, WalletOut
from app.services.wallet_service import get_member_ledger, get_member_wallet

router = APIRouter(prefix="/api/wallet", tags=["wallet"])


@router.get("/{member_id}", response_model=WalletOut)
def read_wallet(
    member_id: int = Path(..., gt=0),
    db: Session = Depends(get_db),
):
    """Return member wallet balance and transaction ledger."""
    return get_member_wallet(db=db, member_id=member_id)


@router.get("/{member_id}/ledger", response_model=list[LedgerEntryOut])
def read_wallet_ledger(
    member_id: int = Path(..., gt=0),
    db: Session = Depends(get_db),
):
    """Return member transaction ledger entries."""
    return get_member_ledger(db=db, member_id=member_id)
