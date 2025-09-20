

/**
 * 页面-跳转处理
 */

import { IAsync } from "../../api/event/IAsync";
import { E_GameMainPage } from "../../data/defines/E_GameMainPage";
import { E_FunctionUnLockId } from "../../data/defs/unlock/E_FunctionUnLockId";
import { MyServer } from "../../data/MyServer";
import { SDFuction } from "../../data/server/SDFuction";
import { E_AsyncEvent } from "../../game/E_AsyncEvent";
import { WndTrain } from "../train/WndTrain";
import { WndTrailTower } from "../trial_tower/WndTrialTower";
import { WndSignIn } from "../walfare/WndSignIn";
import { WndWorldBoss } from "../world_boss/WndWorldBoss";
import { E_JumpID } from "./E_JumpID";
import { WndMissionGrowup } from "../mission/WndMissionGrowup";
import { WndArena } from "../arena/WndArena";
import { WndMissionDaily } from "../mission/WndMissionDaily";
import { E_SHOP_TYPE, WndShop } from "../shop/WndShop";
import { E_ShopId } from "../../data/defs/shop/E_ShopId";
import WndTalent from "../talent/WndTalent";
import WndPray from "../pray/WndPray";
import { WndhandUpReward } from "../handUpReward/WndhandUpReward";
import { ITimer } from "../../api/timer/ITimer";

export class WndJumpTo {
    /**跳转到指定界面 */
    public static process(jumpId: number, cb: Function): void {
        switch (jumpId) {
            case E_JumpID.Sign:
                WndSignIn.open();
                break;
            case E_JumpID.Lottery:
                IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.GameSceneOpenPage), E_GameMainPage.Lottery);
                break;
            case E_JumpID.Battle:
                IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.GameSceneOpenPage), E_GameMainPage.Battle);
                break;
            case E_JumpID.TrialTower:
                WndTrailTower.open();
                break;
            case E_JumpID.WorldBoss:
                WndWorldBoss.open();
                break;
            case E_JumpID.Furnace:
                IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.GameSceneOpenPage), E_GameMainPage.Furnace);
                break;
            case E_JumpID.Hero:
                IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.GameSceneOpenPage), E_GameMainPage.Hero);
                break;
            case E_JumpID.Pet:
                IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.GameSceneOpenPage), E_GameMainPage.Pet);
                break;
            case E_JumpID.Train:
                //IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.GameSceneOpenPage), E_GameMainPage.Hero);
                WndTrain.open();
                break;
            case E_JumpID.HandUpReward:
                // IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.GameSceneOpenPage), E_GameMainPage.Battle);
                WndhandUpReward.open();
                break;
            case E_JumpID.MainTask:
                //IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.GameSceneOpenPage), E_GameMainPage.Battle);
                WndMissionGrowup.open();
                break;
            case E_JumpID.Arena:
                // IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.GameSceneOpenPage), E_GameMainPage.World);
                WndArena.open();
                break;
            case E_JumpID.DailyTask:
                // IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.GameSceneOpenPage), E_GameMainPage.Battle);
                WndMissionDaily.open();
                break;
            case E_JumpID.JishiShop:
                // IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.GameSceneOpenPage), E_GameMainPage.World);
                WndShop.open(E_SHOP_TYPE.WanderingMerchant, E_ShopId.Market);
                break;
            case E_JumpID.WonderShop:
                // IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.GameSceneOpenPage), E_GameMainPage.World);
                WndShop.open(E_SHOP_TYPE.WanderingMerchant, E_ShopId.WanderingMerchant);
                break;
            case E_JumpID.ArenaJifenShop:
                //IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.GameSceneOpenPage), E_GameMainPage.World);
                WndShop.open(E_SHOP_TYPE.ARENA, E_ShopId.Integral);
                break;
            case E_JumpID.ArenaAcheShop:
                //IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.GameSceneOpenPage), E_GameMainPage.World);
                WndShop.open(E_SHOP_TYPE.ARENA, E_ShopId.PurchaseLimit);
                break;
            case E_JumpID.Talent:
                //IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.GameSceneOpenPage), E_GameMainPage.Hero);
                WndTalent.open();
                break;
            case E_JumpID.pray:
                //  IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.GameSceneOpenPage), E_GameMainPage.Hero);
                WndPray.open();
                break;
        }
        if (cb) {
            cb();
        }
    }
    /**功能是否解锁 */
    public static modelisUnlock(jumpID: number) {
        switch (jumpID) {
            case E_JumpID.Sign: {
                let unlockID = E_FunctionUnLockId.sign;
                let isUnlock = SDFuction.isUnlock(MyServer.sdPlayer, unlockID);
                if (!isUnlock) {

                    return false;
                }
                break;
            }
            case E_JumpID.Lottery: {
                let unlockID = E_FunctionUnLockId.lotteryEnter;
                let isUnlock = SDFuction.isUnlock(MyServer.sdPlayer, unlockID);
                if (!isUnlock) {

                    return false;
                }
                break;
            }
            case E_JumpID.WorldBoss: {
                let unlockID = E_FunctionUnLockId.worldBoss;
                let isUnlock = SDFuction.isUnlock(MyServer.sdPlayer, unlockID);
                if (!isUnlock) {
                    return false;
                }
                break;
            }
            case E_JumpID.Furnace: {
                let unlockID = E_FunctionUnLockId.reforgeEnter;
                let isUnlock = SDFuction.isUnlock(MyServer.sdPlayer, unlockID);
                if (!isUnlock) {
                    return false;
                }
                break;
            }
            case E_JumpID.Hero: {
                let unlockID = E_FunctionUnLockId.heroEnter;
                let isUnlock = SDFuction.isUnlock(MyServer.sdPlayer, unlockID);
                if (!isUnlock) {
                    return false;
                }
                break;
            }
            case E_JumpID.Pet: {
                let unlockID = E_FunctionUnLockId.petEnter;
                let isUnlock = SDFuction.isUnlock(MyServer.sdPlayer, unlockID);
                if (!isUnlock) {
                    return false;
                }
                break;
            }
            case E_JumpID.Train: {
                let unlockID = E_FunctionUnLockId.tran;
                let isUnlock = SDFuction.isUnlock(MyServer.sdPlayer, unlockID);
                if (!isUnlock) {
                    return false;
                }
                break;
            }
            case E_JumpID.TrialTower: {
                let unlockID = E_FunctionUnLockId.trialTower;
                let isUnlock = SDFuction.isUnlock(MyServer.sdPlayer, unlockID);
                if (!isUnlock) {
                    return false;
                }
                break;
            }
            case E_JumpID.JishiShop: {
                let unlockID = E_FunctionUnLockId.jishiShop;
                let shopLock = E_FunctionUnLockId.shop;
                let isUnlock = SDFuction.isUnlock(MyServer.sdPlayer, shopLock) && SDFuction.isUnlock(MyServer.sdPlayer, unlockID);
                if (!isUnlock) {
                    return false;
                }
                break;
            }
            case E_JumpID.WonderShop: {
                let unlockID = E_FunctionUnLockId.wonderShop;
                let shopLock = E_FunctionUnLockId.shop;
                let isUnlock = SDFuction.isUnlock(MyServer.sdPlayer, shopLock) && SDFuction.isUnlock(MyServer.sdPlayer, unlockID);
                if (!isUnlock) {
                    return false;
                }
                break;
            }
            case E_JumpID.ArenaJifenShop: {
                let unlockID = E_FunctionUnLockId.arenaJifenShop;
                let arenaUnlockID = E_FunctionUnLockId.arena;
                let isUnlock = SDFuction.isUnlock(MyServer.sdPlayer, unlockID) && SDFuction.isUnlock(MyServer.sdPlayer, arenaUnlockID);
                if (!isUnlock) {
                    return false;
                }
                break;
            }
            case E_JumpID.ArenaAcheShop: {
                let unlockID = E_FunctionUnLockId.arenaAcheShop;
                let arenaUnlockID = E_FunctionUnLockId.arena;
                let isUnlock = SDFuction.isUnlock(MyServer.sdPlayer, unlockID) && SDFuction.isUnlock(MyServer.sdPlayer, arenaUnlockID);
                if (!isUnlock) {
                    return false;
                }
                break;
            }
        }

        return true;

    }
}