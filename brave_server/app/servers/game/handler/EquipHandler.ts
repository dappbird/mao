import { Application, BackendSession, getLogger } from 'pinus';
import { MathUtils } from '../../../api/math/MathUtils';
import { ITimer } from '../../../api/timer/ITimer';
import { E_Quality } from '../../../data/defs/com/E_Quality';
import { E_EquipGlobal } from '../../../data/defs/equip/E_EquipGlobal';
import { E_DropFromType } from '../../../data/defs/item/E_DropFromType';
import { E_ItemType } from '../../../data/defs/item/E_ItemType';
import { E_MissionEventType } from '../../../data/defs/mission/E_MissionEventType';
import { E_MsgCode } from '../../../data/defs/proto/E_MsgCode';
import { CDEquipment } from '../../../data/excel/CDEquipment';
import { CDEquipmentChange } from '../../../data/excel/CDEquipmentChange';
import { CDEquipmentGlobal } from '../../../data/excel/CDEquipmentGlobal';
import { CDEquipmentLevel } from '../../../data/excel/CDEquipmentLevel';
import { CDEquipmentStrengthen } from '../../../data/excel/CDEquipmentStrengthen';
import { CDEquipmentUpgrade, E_CDEquipmentUpgrade } from '../../../data/excel/CDEquipmentUpgrade';
import { SDDrop } from '../../../data/server/SDDrop';
import { SDEquip } from '../../../data/server/SDEquip';
import { SDItem } from '../../../data/server/SDItem';
import { SDMission } from '../../../data/server/SDMission';
import { SDPlayer } from '../../../data/server/SDPlayer';
import { Equip } from '../../../data/struct/Equip';
import { EquipManager } from '../../../data/struct/EquipManager';
import { Player } from '../../../data/struct/Player';
import { ExceptionUtils } from '../../../utils/ExceptionUtils';


export default function (app: Application) {
    return new EquipHandler(app);
}

export class EquipHandler {
    constructor(private app: Application) {

    }


    /**
     * 默认前置处理
     * @param session 
     * @param equipID 
     * @param cb 
     * @returns 
     */
    private async beforeProcess(
        session: BackendSession,
        equipID: number,
        cb: ((player: Player, equip: Equip, config: CDEquipment, levelConfig: CDEquipmentLevel, strengthConfig: CDEquipmentStrengthen) => any))
        : Promise<any> {
        return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {
            const equip: Equip = player.equipManager.getEquip(equipID);
            if (!equip) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.EquipNotFind,
                    i: equipID
                });
            }

            const config = SDEquip.getEquipConfig(equip);
            if (!config) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.EquipConfigNotFind,
                    i: equip.configId
                });
            }

            const levelConfig = SDEquip.getLevelConfig(equip);
            if (!levelConfig) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.EquipLevelConfigNotFind,
                    i: SDEquip.getLevelConfigId(equip)
                });
            }

            const strengthConfig = SDEquip.getStrengthConfig(equip);
            if (!strengthConfig) {
                const strength = SDEquip.getStrengthConfigID(equip);
                getLogger('excel').warn('CDEquipmentStrengthen 获取不到 ID = ' + (strength));
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.EquipStrengthConfigNotFind,
                    i: strength
                });
            }

            return cb(player, equip, config, levelConfig, strengthConfig);
        });
    }


    /**
     * 穿上
     * @param msg 
     * @param session 
     * @returns 
     */
    public async wear(msg: any, session: BackendSession) {
        const equipId: number = msg.equip_id;
        return await this.beforeProcess(session, equipId, (player: Player, equip: Equip, config: CDEquipment, levelConfig: CDEquipmentLevel) => {
            //玩家等级不足
            if (player.playerInfo.level < equip.level) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: 1,   //玩家等级不足
                    i: equip.level
                });
            }

            //新旧是同一件
            const equipManager: EquipManager = player.equipManager;
            const curWearID = equipManager.getWear(config.group);
            if (curWearID === equipId) {
                return {
                    c: 0,
                    i: equipId,
                    io: curWearID
                };
            }

            //神话装备数量
            const mythQuality = E_Quality.Red;
            if (equip.quality >= mythQuality) {
                const mythNum = SDEquip.getQualityEquipWearMaxNum(player, mythQuality);
                const cur = SDEquip.getQualityEquipWearNum(player, mythQuality);
                //超过
                if (cur >= mythNum) {
                    const eq = equipManager.getEquip(curWearID);
                    const curWearIsMyth = eq && eq.quality >= mythQuality;
                    if (!curWearIsMyth) {
                        return ExceptionUtils.addMsgErrorInfo({
                            c: 2,   //神话装备穿戴数量不足
                            i: cur
                        });
                    }
                }
            }

            //穿戴成功
            equipManager.putWear(config.group, equipId);

            //
            return {
                c: 0,
                i: equipId,
                io: curWearID
            };
        });
    }


    /**
     * 卸下
     * @param msg 
     * @param session 
     * @returns 
     */
    public async remove(msg: any, session: BackendSession) {
        const equipID: number = msg.equip_id;
        return await this.beforeProcess(session, equipID, (player: Player, equip: Equip, config: CDEquipment) => {
            const equipManager = player.equipManager;
            const curWearID = equipManager.getWear(config.group);
            if (equipID !== curWearID) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: 1,   //此装备未穿戴
                    i: equipID,
                    io: curWearID
                });
            }

            //卸下成功
            equipManager.removeWear(config.group);

            return {
                c: 0,
                i: equipID
            };
        });
    }


    /**
     * 洗练
     * @param msg 
     * @param session 
     * @returns 
     */
    public async recast(msg: any, session: BackendSession) {
        const equipID: number = msg.equip_id;
        return await this.beforeProcess(session, equipID, (player: Player, equip: Equip, config: CDEquipment, levelConfig: CDEquipmentLevel) => {
            //道具是否充足
            const costItemID = levelConfig.recastCostItem;
            const costItemNum = levelConfig.recastCostNum;
            const count = player.getItemNum(costItemID);
            if (count < costItemNum) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.ItemNotEnough,   //道具不足
                    i: costItemID,
                    have: count,
                    need: costItemNum
                });
            }

            const nowTime = ITimer.getServerTime();

            //扣除道具
            SDItem.updateItemNum(player, costItemID, -costItemNum, nowTime);
            //洗练
            SDEquip.recast(equip, config, levelConfig);

            SDMission.addSaveEventCount(player, E_MissionEventType.EQUIP_RECAST, 1);

            //洗练成功
            return {
                c: 0,
                i: equipID
            };
        });
    }


    /**
     * 重铸
     * @param msg 
     * @param session 
     * @returns 
     */
    public async reforge(msg: any, session: BackendSession) {
        const equipID: number = msg.equip_id;
        return await this.beforeProcess(session, equipID, (player: Player, equip: Equip, config: CDEquipment, levelConfig: CDEquipmentLevel) => {
            //道具是否充足
            const costItemID = levelConfig.reforgeCostItem;
            const costItemNum = levelConfig.reforgeCostNum;
            const count = player.getItemNum(costItemID);
            if (count < costItemNum) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.ItemNotEnough,   //道具不足
                    i: costItemID,
                    have: count,
                    need: costItemNum
                });
            }

            const nowTime = ITimer.getServerTime();

            //扣除道具
            SDItem.updateItemNum(player, costItemID, -costItemNum, nowTime);
            //重铸
            SDEquip.reforge(equip, config, levelConfig);

            SDMission.addSaveEventCount(player, E_MissionEventType.EQUIP_REFORGE, 1);

            //重铸成功
            return {
                c: 0,
                i: equipID
            };
        });
    }


    /**
     * 强化
     * @param msg 
     * @param session 
     * @returns 
     */
    public async strengthen(msg: any, session: BackendSession) {
        const equipID: number = msg.equip_id;
        return await this.beforeProcess(session, equipID, (player: Player, equip: Equip, config: CDEquipment, levelConfig: CDEquipmentLevel, strConfig: CDEquipmentStrengthen) => {
            //强化等级到了
            const maxStrength = levelConfig.maxStrengthenLevel;
            if (equip.streng >= maxStrength) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: 1,   //等级已满
                    i: equipID,
                    lv: equip.streng,
                    lvx: maxStrength
                });
            }

            //道具是否充足
            const costItemID = strConfig.costItem;
            const costItemNum = SDEquip.getEquipStrengthCostNum(strConfig, levelConfig);
            const count = player.getItemNum(costItemID);
            if (count < costItemNum) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.ItemNotEnough,   //道具不足
                    i: costItemID,
                    have: count,
                    need: costItemNum
                });
            }

            const nowTime = ITimer.getServerTime();

            //扣除道具
            SDItem.updateItemNum(player, costItemID, -costItemNum, nowTime);

            //强化
            let addLv = -1;
            let strength = equip.streng;
            {
                const r = MathUtils.random(0, 10000);
                if (r >= strConfig.upgradeRate[0] && r < strConfig.upgradeRate[1]) {
                    addLv = 1;   //成功
                }
                else if (r >= strConfig.remainRate[0] && r < strConfig.remainRate[1]) {
                    addLv = 0;   //保持不变
                }
                else {
                    //降低
                    const rs = strConfig.degradeRange;
                    const del = rs.length === 1 ? rs[0] : MathUtils.random(rs[0], rs[rs.length - 1]);
                    if (del <= 0) {
                        addLv = 0;
                    }
                    else {
                        addLv = -del;
                    }
                }

                if (0 !== addLv) {
                    addLv = MathUtils.clamp(equip.streng + addLv, 0, maxStrength) - equip.streng;
                    equip.streng += addLv;
                }
            }

            SDMission.addSaveEventCount(player, E_MissionEventType.EQUIP_REINFORCE, 1);

            //强化成功
            return {
                c: 0,
                i: equipID,
                lv: equip.streng,
                ov: strength
            };
        });
    }


    /**
     * 萃取
     * @param msg 
     * @param session 
     * @returns 
     */
    public async extract(msg: any, session: BackendSession) {
        const equipID: number = msg.equip_id;
        return await this.beforeProcess(session, equipID, (player: Player, equip: Equip, config: CDEquipment, levelConfig: CDEquipmentLevel) => {
            //生成的符纹不存在
            if (config.runeID <= 0) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: 3
                });
            }

            //符文
            if (player.getItemNum(config.runeID) > 0) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: 4,   //符文已存在
                    i: config.runeID
                });
            }

            //品质
            const needQuality = CDEquipmentGlobal.getData(E_EquipGlobal.ExtractQuality).value;
            if (equip.quality < needQuality) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: 1,   //品质不够
                    i: equip.quality,
                    need: needQuality
                });
            }

            //等级
            const needLevel = CDEquipmentGlobal.getData(E_EquipGlobal.ExtractMaxLevel).value;
            if (equip.level < needLevel) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: 2,   //等级不够
                    i: equip.level,
                    need: needLevel
                });
            }

            //消耗
            const costItemID = config.extractCostItem;
            const costItemNum = config.extractCosNum;
            const count = player.getItemNum(costItemID);
            if (count < costItemNum) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.ItemNotEnough,   //道具不足
                    i: costItemID,
                    have: count,
                    need: costItemNum
                });
            }

            const nowTime = ITimer.getServerTime();
            SDItem.updateItemNum(player, costItemID, -costItemNum, nowTime);
            SDItem.updateItemNum(player, config.runeID, 1, nowTime);  //获得符文
            SDMission.addSaveEventCount(player, E_MissionEventType.EQUIP_EXTRACT, 1);

            //已穿装备，要卸下
            const equipManager = player.equipManager;
            equipManager.removeEquip(equipID);

            const curWearID = equipManager.getWear(config.group);
            const removeWear = equipID === curWearID;
            if (removeWear) {
                equipManager.removeWear(config.group);
            }

            //萃取成功
            return {
                c: 0,
                i: equipID,
                rune: config.runeID
            };
        });
    }


    /**
    * 分解
    * @param msg 
    * @param session 
    * @returns 
    */
    public async smelt(msg: any, session: BackendSession) {
        const equipIds: number[] = msg.ids;
        return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {
            let itemId = 0;
            let itemsNum = 0;
            const equipManager = player.equipManager;

            for (let i = equipIds.length - 1; i >= 0; i--) {
                const equip = equipManager.getEquip(equipIds[i]);
                if (!equip) {
                    return ExceptionUtils.addMsgErrorInfo({
                        c: E_MsgCode.EquipNotFind,
                        i: equipIds[i]
                    });
                }

                const levelConfig = SDEquip.getLevelConfig(equip);
                if (!levelConfig) {
                    return ExceptionUtils.addMsgErrorInfo({
                        c: E_MsgCode.EquipLevelConfigNotFind,
                        i: SDEquip.getLevelConfigId(equip)
                    });
                }

                const strengthConfig = SDEquip.getStrengthConfig(equip);
                const rn = SDEquip.getEquipSmeltReturnNum(strengthConfig, levelConfig);
                if (rn > 0) {
                    itemsNum += rn;
                    if (itemId <= 0) {
                        itemId = levelConfig.smeltItem;
                    }
                }
            }

            const nowTime = ITimer.getServerTime();
            SDItem.updateItemNum(player, itemId, itemsNum, nowTime);

            for (let i = equipIds.length - 1; i >= 0; i--) {
                const equipID = equipIds[i];
                const config = SDEquip.getEquipConfig(equipManager.getEquip(equipID));
                if (equipManager.getWear(config.group) === equipID) {
                    equipManager.removeWear(config.group);
                }
                equipManager.removeEquip(equipID);
            }

            const drop = SDDrop.create();
            SDDrop.addDropInfoItem(itemId, itemsNum, drop);
            const dropInfo = SDDrop.giveDropToPlayer(player, drop, E_DropFromType.Smelt);

            //
            SDMission.addSaveEventCount(player, E_MissionEventType.EquipSmeltCount, equipIds.length);

            //返回成功
            return {
                c: 0,
                drop: dropInfo
            };
        });
    }


    /**
     * 转化
     * @param msg 
     * @param session 
     * @returns 
     */
    public async change(msg: any, session: BackendSession) {
        const equipID: number = msg.equip_id;

        return await this.beforeProcess(session, equipID, (player: Player, equip: Equip, config: CDEquipment, levelConfig: CDEquipmentLevel) => {
            const r = SDEquip.isCanChange(player, equipID, false);
            if (r !== 0) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: r,
                    i: equipID
                });
            }

            const changeConfig = CDEquipmentChange.getData(equip.level);

            //消耗
            const costItemID = changeConfig.costItem;
            const costItemNum = changeConfig.costNum;
            const count = player.getItemNum(costItemID);
            if (count < costItemNum) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.ItemNotEnough,   //道具不足
                    i: costItemID,
                    have: count,
                    need: costItemNum
                });
            }

            const nowTime = ITimer.getServerTime();

            //删除装备
            player.equipManager.removeEquip(equip.equipId);

            //扣除道具
            SDItem.updateItemNum(player, costItemID, -costItemNum, nowTime);

            //掉落物品
            const dropId = changeConfig.baseChangeid + equip.quality + config.group;
            const dropInfo = SDDrop.givePlayerDefaultDrop(player, dropId);

            //记录事件
            SDMission.addSaveEventCount(player, E_MissionEventType.EQUIP_TRANS, 1);

            //返回成功
            return {
                c: 0,
                drop: dropInfo,
                id: equip.equipId
            };
        });
    }


    /**
    * 升级
    * @param msg 
    * @param session 
    * @returns 
    */
    public async levelup(msg: any, session: BackendSession) {
        const ids: number[] = msg.equip_list;

        return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {
            const outs = [];
            const r = SDEquip.isCanLevelUpList(player, ids, outs, false);
            if (r !== 0) {
                if (r !== E_MsgCode.ItemNotEnough) {
                    return ExceptionUtils.addMsgErrorInfo({
                        c: r,
                        i: outs[0]
                    });
                }
                else {
                    return ExceptionUtils.addMsgErrorInfo({
                        c: r,   //道具不足
                        i: outs[0],
                        need: outs[1],
                        have: player.getItemNum(outs[0])
                    });
                }
            }

            const costItemID = outs[0];
            const costItemNum = outs[1];
            const selQuality = outs[2];
            const selLevel = outs[3];

            const upgradeConfig = CDEquipmentUpgrade.getData(selLevel);
            const rate = upgradeConfig.getAttr(E_CDEquipmentUpgrade.successRate_2 + (ids.length - 2));

            let style = -1;
            let group = -1;

            //获取类型和部位
            {
                let configID = 0;
                for (let i = 0; i < ids.length; i++) {
                    const equip = player.equipManager.getEquip(ids[i]);
                    if (i === 0) {
                        configID = equip.configId;
                    }
                    else if (configID !== equip.configId) {
                        configID = -1;
                        break;
                    }
                }

                do {
                    if (configID > 0) {
                        const config = CDEquipment.getData(configID);
                        if (config) {
                            style = config.style;
                            group = config.group;
                            break;
                        }
                    }

                    for (let i = 0; i < ids.length; i++) {
                        const equip = player.equipManager.getEquip(ids[i]);
                        const config = SDEquip.getEquipConfig(equip);
                        if (config) {
                            if (i === 0) {
                                group = config.group;
                            }
                            else if (group !== config.group) {
                                group = -1;
                                break;
                            }
                        }
                    }
                } while (false);

                //随机
                if (style === -1) {
                    style = 0;
                }
                if (group === -1) {
                    group = 0;  //MathUtils.random(E_EquipPos.Unknown + 1, E_EquipPos.EnumCount - 1);
                }
            }

            const nowTime = ITimer.getServerTime();
            let dropInfo: string = null;
            let success = false;

            if (Math.random() * 100 <= rate) {
                success = true;
                //成功
                let newStrengLevel = 0;
                {
                    for (let i = 0; i < ids.length; i++) {
                        const equip = player.equipManager.getEquip(ids[i]);
                        if (newStrengLevel < equip.streng) {
                            newStrengLevel = equip.streng;
                        }
                    }

                    const delv = MathUtils.random(upgradeConfig.strengthenReduceLow, upgradeConfig.strengthenReduceUp);
                    newStrengLevel -= delv;
                    if (newStrengLevel < 0) {
                        newStrengLevel = 0;
                    }
                }

                const level = upgradeConfig.upgradeLv;
                const dropSetId = 100000 + selQuality * 10000 + group * 1000 + style;
                const drop = SDDrop.create();
                SDDrop.processDropSet(drop, player, dropSetId, level, 1);

                //装备强化等级变化
                {
                    const list = drop.uniqIds[E_ItemType.Equip];
                    for (let i = list.length - 1; i >= 0; i--) {
                        const equip = player.equipManager.getEquip(list[i]);
                        if (equip) {
                            equip.streng = newStrengLevel;
                        }
                    }
                }
            }
            else {
                //失败
                //掉落物品
                const dropId = upgradeConfig.getAttr(E_CDEquipmentUpgrade.failDropGroup_2 + (ids.length - 2));
                dropInfo = SDDrop.givePlayerDefaultDrop(player, dropId);
            }

            //删除装备
            for (let i = 0; i < ids.length; i++) {
                player.equipManager.removeEquip(ids[i]);
            }

            //扣除道具
            SDItem.updateItemNum(player, costItemID, -costItemNum, nowTime);

            //记录数据
            SDMission.addSaveEventCount(player, E_MissionEventType.EQUIP_UPGRADE, 1);

            //返回成功
            return {
                c: 0,
                drop: dropInfo,
                success: success
            };
        });
    }


    /**
     * 升级
     * @param msg 
     * @param session 
     * @returns 
     */
    public async setSortedID(msg: any, session: BackendSession) {
        const id: number = msg.id;
        return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {
            player.equipManager.sortedEquipId = id;
            return {
                c: 0,
                id: id
            };
        });
    }
}