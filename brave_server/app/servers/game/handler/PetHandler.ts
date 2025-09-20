import { Application, BackendSession } from "pinus";
import { ITimer } from "../../../api/timer/ITimer";
import { E_MissionEventType } from "../../../data/defs/mission/E_MissionEventType";
import { E_PetConfig } from "../../../data/defs/pet/E_PetConfig";
import { E_PetGlobal } from "../../../data/defs/pet/E_PetGlobal";
import { E_PetRare } from "../../../data/defs/pet/E_PetRare";
import { E_MsgCode } from "../../../data/defs/proto/E_MsgCode";
import { CDBuyTimes } from "../../../data/excel/CDBuyTimes";
import { CDItem } from "../../../data/excel/CDItem";
import { CDPet } from "../../../data/excel/CDPet";
import { CDPetGlobal } from "../../../data/excel/CDPetGlobal";
import { CDPetLv, E_CDPetLv } from "../../../data/excel/CDPetLv";
import { CDPetRank, E_CDPetRank } from "../../../data/excel/CDPetRank";
import { CDPetWake } from "../../../data/excel/CDPetWake";
import { SDDrop } from "../../../data/server/SDDrop";
import { SDItem } from "../../../data/server/SDItem";
import { SDMission } from "../../../data/server/SDMission";
import { SDPet } from "../../../data/server/SDPet";
import { SDPlayer } from "../../../data/server/SDPlayer";
import { Player } from "../../../data/struct/Player";
import { ExceptionUtils } from "../../../utils/ExceptionUtils";


export default function (app: Application) {
    return new PetHandler(app);
}


/**
 * 宠物
 */
export class PetHandler {
    constructor(private app: Application) {
    }



    /**
     * 背包升级
     * @param msg 
     * @param session 
     * @returns 
     */
    public async levelUpBag(msg: any, session: BackendSession) {
        return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {
            let config = CDBuyTimes.getData(player.petManager.bagLevel);
            if (!config) {
                const vs = CDBuyTimes.datas.getValues();
                config = vs[vs.length - 1];
            }

            const costItemID = CDPetGlobal.getData(E_PetGlobal.BagExtendCostItemID).value;
            const itemConfig = CDItem.getData(costItemID);
            if (!itemConfig) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.ItemConfigNotFind,
                    i: costItemID
                });
            }

            const costItemNum = config.petBagCost;
            const count = player.getItemNum(costItemID);

            //道具不足
            if (count < costItemNum) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.ItemNotEnough,
                    i: costItemID,
                    have: count,
                    need: costItemNum
                });
            }

            const nowTime = ITimer.getServerTime();

            //扣除道具，升级
            SDItem.updateItemNum(player, costItemID, -costItemNum, nowTime);
            player.petManager.bagLevel++;

            return {
                c: 0,
                level: player.petManager.bagLevel
            };
        });
    }



    /**
     * 宠物升级
     * @param msg 
     * @param session 
     * @returns 
     */
    public async levelUpPet(msg: any, session: BackendSession) {
        const petID: number = msg.id;
        return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {
            //找不到宠物
            const pet = player.petManager.getPet(petID);
            if (!pet) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.PetNotFind,
                    i: pet.petId
                });
            }

            //达到最高等级
            if (SDPet.isPetLevelMax(pet)) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: 2,
                    id: pet.petId
                });
            }

            const levelConfig = CDPetLv.getData(pet.petLevel);

            //等级限制
            if (levelConfig.reqPlayerLv > player.playerInfo.level){
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.PlayerLevelUnFit,
                    i: levelConfig.reqPlayerLv
                });
            }

            for (let i = 0; i < 3; i++) {
                const costItemNum = levelConfig.getAttr(E_CDPetLv.costINum1 + i);
                if (0 === costItemNum) {
                    continue;
                }

                const costItemID = CDPetGlobal.getData(E_PetGlobal.LevelUpCostItem1 + i).value;
                const itemConfig = CDItem.getData(costItemID);
                if (!itemConfig) {
                    continue;
                }

                const count = player.getItemNum(costItemID);

                //道具不足
                if (count < costItemNum) {
                    return ExceptionUtils.addMsgErrorInfo({
                        c: E_MsgCode.ItemNotEnough,
                        i: costItemID,
                        have: count,
                        need: costItemNum
                    });
                }

                const nowTime = ITimer.getServerTime();

                //扣除道具
                SDItem.updateItemNum(player, costItemID, -costItemNum, nowTime);
            }

            pet.petLevel++;

            //统计
            SDMission.addSaveEventCount(player, E_MissionEventType.PET_LEVELUP, 1);

            return {
                c: 0,
                id: pet.petId,
                level: pet.petLevel
            };
        });
    }


    /**
    * 宠物进阶
    * @param msg 
    * @param session 
    * @returns 
    */
    public async evolution(msg: any, session: BackendSession) {
        const petID: number = msg.id;
        return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {
            //找不到宠物
            const pet = player.petManager.getPet(petID);
            if (!pet) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.PetNotFind,
                    i: pet.petId,
                });
            }

            //达到最高阶
            if (SDPet.isPetEvolutionMax(pet)) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: 2,
                    id: pet.petId
                });
            }

            const evolutionConfig = CDPetRank.getData(pet.evolutionLevel);
            const config = CDPet.getData(pet.configId);

            for (let i = 0; i < 3; i++) {
                const costItemNum = evolutionConfig.getAttr(E_CDPetRank.costINum1 + i);
                if (0 === costItemNum) {
                    continue;
                }

                let costItemId = 0;
                if (i === 0) {
                    costItemId = config.rankItem;
                }
                else if (i === 1) {
                    costItemId = config.rankItem2;
                }
                else {
                    costItemId = CDPetGlobal.getData(E_PetGlobal.EvolutionCostItem1 + i).value;
                }

                const itemConfig = CDItem.getData(costItemId);
                if (!itemConfig) {
                    continue;
                }

                const count = player.getItemNum(costItemId);

                //道具不足
                if (count < costItemNum) {
                    return ExceptionUtils.addMsgErrorInfo({
                        c: E_MsgCode.ItemNotEnough,
                        i: costItemId,
                        have: count,
                        need: costItemNum
                    });
                }

                const nowTime = ITimer.getServerTime();

                //扣除道具
                SDItem.updateItemNum(player, costItemId, -costItemNum, nowTime);
            }

            pet.evolutionLevel++;

            return {
                c: 0,
                id: pet.petId,
                level: pet.evolutionLevel
            };
        });
    }


    /**
     * 宠物觉醒
     * @param msg 
     * @param session 
     * @returns 
     */
    public async wake(msg: any, session: BackendSession) {
        const petID: number = msg.id;
        return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {
            //找不到宠物
            const pet = player.petManager.getPet(petID);
            if (!pet) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.PetNotFind,
                    i: pet.petId,
                });
            }

            //达到最高阶
            if (SDPet.isPetWakeMax(player, pet)) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: 2,
                    id: pet.petId,
                });
            }

            const config = CDPet.getData(pet.configId);
            const wakeConfig = CDPetWake.getData(config.wakeBaseid + pet.wakeLevel);
            if (!wakeConfig) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.PetAwakeConfigNotFind,
                    i: pet.petId
                });
            }

            const costItemNum = wakeConfig.costNum;
            const costItemID = wakeConfig.costItem;
            const itemConfig = CDItem.getData(costItemID);
            if (!itemConfig) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.ItemConfigNotFind,
                    i: costItemID,
                });
            }

            const count = player.getItemNum(costItemID);

            //道具不足
            if (count < costItemNum) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.ItemNotEnough,
                    i: costItemID,
                    have: count,
                    need: costItemNum
                });
            }

            const nowTime = ITimer.getServerTime();

            //扣除道具
            SDItem.updateItemNum(player, costItemID, -costItemNum, nowTime);

            //进阶
            pet.wakeLevel++;

            return {
                c: 0,
                id: pet.petId,
                level: pet.wakeLevel
            };
        });
    }


    /**
    * 宠物分解
    * @param msg 
    * @param session 
    * @returns 
    */
    public async decompose(msg: any, session: BackendSession) {
        const list: number[] = msg.ids;
        return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {
            const drop = SDDrop.create();

            for (let i = 0; i < list.length; i++) {
                const r = SDPet.decompose(player, list[i], drop);
                if (r !== 0) {
                    drop.destroy();
                    return ExceptionUtils.addMsgErrorInfo({
                        c: r,
                        i: list[i]
                    });
                }
            }

            //执行
            const dropInfo = SDDrop.giveDropToPlayer(player, drop);

            return {
                c: 0,
                ids: list,
                drop: dropInfo
            };
        });
    }


    /**
     * 宠物批量分解
     * @param msg 
     * @param session 
     * @returns 
   */
    public async batchDecompose(msg: any, session: BackendSession) {
        const rare: E_PetRare = msg.rare;
        return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {
            //查找
            const list = [];
            const pm = player.petManager;
            const vs = pm.getPetValues();
            for (let i = 0, len = vs.length; i < len; i++) {
                if (vs[i].lock || vs[i].fightPos > 0) {
                    continue;
                }
                const config = CDPet.getData(vs[i].configId);
                if (!config || config.rare !== rare) {
                    continue;
                }
                list.push(vs[i].petId);
            }

            const drop = SDDrop.create();

            //分解
            for (let i = 0; i < list.length; i++) {
                const r = SDPet.decompose(player, list[i], drop);
                if (r !== 0) {
                    drop.destroy();
                    return ExceptionUtils.addMsgErrorInfo({
                        c: r,
                        i: list[i]
                    });
                }
            }

            //执行
            const dropInfo = SDDrop.giveDropToPlayer(player, drop);

            return {
                c: 0,
                ids: list,
                drop: dropInfo
            };
        });
    }


    /**
     * 宠物上阵
     * @param msg 
     * @param session 
     * @returns 
    */
    public async onPos(msg: any, session: BackendSession) {
        const petId: number = msg.id;
        return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {
            //找不到宠物
            const pet = player.petManager.getPet(petId);
            if (!pet) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.PetNotFind,
                    i: petId,
                });
            }

            //位置
            if (0 === pet.fightPos) {
                const vs = player.petManager.getFightingValues();
                let pos = 0;
                for (let i = 1; i <= E_PetConfig.MaxFightPos; i++) {
                    if (!SDPet.isFightPosOpen(player, i)) {
                        continue;
                    }
                    if (vs.indexOf(i) === -1) {
                        pos = i;
                        break;
                    }
                }

                if (0 === pos) {
                    return ExceptionUtils.addMsgErrorInfo({
                        c: 1,
                        i: pet.petId,
                    });
                }

                player.petManager.putFighting(petId, pos);
                pet.fightPos = pos;
            }

            return {
                c: 0,
                id: pet.petId,
                pos: pet.fightPos
            };
        });
    }


    /**
    * 宠物下阵
    * @param msg 
    * @param session 
    * @returns 
    */
    public async offPos(msg: any, session: BackendSession) {
        const petId: number = msg.id;
        return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {
            //找不到宠物
            const pet = player.petManager.getPet(petId);
            if (!pet) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.PetNotFind,
                    i: pet.petId,
                });
            }

            player.petManager.removeFighting(petId);
            pet.fightPos = 0;

            return {
                c: 0,
                id: pet.petId,
                pos: 0
            };
        });
    }


    /**
     * 宠物上锁
     * @param msg 
     * @param session 
     * @returns 
   */
    public async lock(msg: any, session: BackendSession) {
        const petID: number = msg.id;
        const isLock = msg.lock === 1 || msg.lock === true;
        return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {
            //找不到宠物
            const pet = player.petManager.getPet(petID);
            if (!pet) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.PetNotFind,
                    i: pet.petId,
                });
            }

            pet.lock = isLock;

            return {
                c: 0,
                id: pet.petId,
                lock: isLock ? 1 : 0
            };
        });
    }
}