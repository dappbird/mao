import { Application, BackendSession } from "pinus";
import { ITimer } from "../../../api/timer/ITimer";
import { TimerUtils } from "../../../api/timer/TimerUtils";
import { DBInfo } from "../../../data/database/DBInfo";
import { E_BattleReportType } from "../../../data/defs/battle/E_BattleReportType";
import { E_TimeConfig } from "../../../data/defs/com/E_TimeConfig";
import { E_DBType } from "../../../data/defs/data_base/E_DBType";
import { E_DropFromType } from "../../../data/defs/item/E_DropFromType";
import { E_ItemID } from "../../../data/defs/item/E_ItemID";
import { E_ItemType } from "../../../data/defs/item/E_ItemType";
import { E_MailFromType } from "../../../data/defs/mail/E_MailFromType";
import { E_MailRewardStatus } from "../../../data/defs/mail/E_MailRewardStatus";
import { E_PlayerIncID } from "../../../data/defs/player/E_PlayerIncID";
import { E_MsgCode } from "../../../data/defs/proto/E_MsgCode";
import { CDItem } from "../../../data/excel/CDItem";
import { CDMail } from "../../../data/excel/CDMail";
import { CEDrop } from "../../../data/excel_extend/CEDrop";
import { SDDrop } from "../../../data/server/SDDrop";
import { SDEquip } from "../../../data/server/SDEquip";
import { SDItem } from "../../../data/server/SDItem";
import { SDMission } from "../../../data/server/SDMission";
import { SDPet } from "../../../data/server/SDPet";
import { SDPlayer } from "../../../data/server/SDPlayer";
import { SDStage } from "../../../data/server/SDStage";
import { Mail } from "../../../data/struct/Mail";
import { Player } from "../../../data/struct/Player";
import { SystemPlayer } from "../../../data/struct/SystemPlayer";
import { ExceptionUtils } from "../../../utils/ExceptionUtils";
import { LockerUtils } from "../../../utils/LockerUtils";


export default function (app: Application) {
    return new GMHandler(app);
}


/**
 * GM命令
 */
export class GMHandler {
    constructor(private app: Application) {
    }



    /**
     * 挂机奖励
     * @param msg 
     * @param session 
     * @returns 
     */
    public async cmd(msg: any, session: BackendSession) {
        let cmd: string = msg.cmd;
        cmd = cmd.trim().replace('（', '(').replace('）', ')').replace('，', ',');
        const idx1 = cmd.indexOf('(');
        const idx2 = cmd.indexOf(')', idx1 + 1);

        if (idx1 < 0 || idx2 < 0 || idx1 > idx2) {
            return {
                c: 1,
                desc: '指令格式错误'
            };
        }

        const t = cmd.substring(0, idx1).trim().toLowerCase();
        const pss: string[] = cmd.substring(idx1 + 1, idx2).trim().split(',');
        const ps: string[] = [];

        for (let i = 0; i < pss.length; i++) {
            ps[i] = pss[i].trim().toLowerCase();
        }

        return await SDPlayer.lockSelfProcess(this.app, session, async (player: Player) => {

            const nowTime = ITimer.getServerTime();
            let dropInfo: string = null;

            switch (t) {

                case 'give_pet':
                    {
                        const configID = parseInt(ps[0]);
                        const pet = SDPet.createNew(player, configID);
                        if (!pet) {
                            return ExceptionUtils.addMsgErrorInfo({
                                c: E_MsgCode.PetConfigNotFind,
                                i: configID
                            });
                        }
                    }
                    break;

                case 'set_pet':
                    {
                        const id = parseInt(ps[0]);
                        const level = parseInt(ps[1]);
                        const wake = parseInt(ps[2]);
                        const evolution = parseInt(ps[3]);
                        const vs = player.petManager.getPetValues();
                        let find = false;
                        for (let i = 0; i < vs.length; i++) {
                            if (vs[i].configId === id) {
                                const pet = vs[i];
                                if (level > 0) pet.petLevel = level;
                                if (wake > 0) pet.wakeLevel = wake;
                                if (evolution > 0) pet.evolutionLevel = evolution;
                                find = true;
                            }
                        }
                        if (!find) {
                            return ExceptionUtils.addMsgErrorInfo({
                                c: 1,
                                i: id,
                                desc: '找不到配置id = ' + id + '的宠物'
                            });
                        }
                    }
                    break;

                case 'give_item':
                    {
                        const id = parseInt(ps[0]);
                        const num = parseInt(ps[1]);
                        const level = parseInt(ps[2]);

                        const itemConfig = CDItem.getData(id);
                        if (!itemConfig) {
                            return ExceptionUtils.addMsgErrorInfo({
                                c: E_MsgCode.ItemConfigNotFind,
                                i: id
                            });
                        }

                        switch (itemConfig.itemType) {
                            case E_ItemType.Equip:
                                {
                                    for (let i = 0; i < num; i++) {
                                        const equip = SDEquip.createNew(player, id, level);
                                        if (!equip) {
                                            return ExceptionUtils.addMsgErrorInfo({
                                                c: E_MsgCode.EquipConfigNotFind,
                                                i: id
                                            });
                                        }
                                    }
                                }
                                break;

                            case E_ItemType.Pet:
                                {
                                    const pet = SDPet.createNew(player, id);
                                    if (!pet) {
                                        return ExceptionUtils.addMsgErrorInfo({
                                            c: E_MsgCode.PetConfigNotFind,
                                            i: id
                                        });
                                    }
                                }
                                break;

                            default:
                                {
                                    SDItem.updateItemNum(player, id, num, nowTime);
                                }
                                break;
                        }
                    }
                    break;

                case 'exp':
                    {
                        const expv = parseInt(ps[0]);
                        SDItem.updateItemNum(player, E_ItemID.Exp, expv, nowTime);
                    }
                    break;

                case 'drop':
                    {
                        const dropId = parseInt(ps[0]);
                        const dropList = CEDrop.getDropConfigListByGroupId(player, dropId, 1);
                        const drop = SDDrop.create();
                        SDDrop.processDrop(player, dropList, drop);
                        dropInfo = SDDrop.giveDropToPlayer(player, drop);
                    }
                    break;

                case 'reset_task':
                    {
                        const mt = parseInt(ps[0]);
                        SDMission.updateTaskDataGM(this.app, player, mt, ITimer.getServerTime());
                    }
                    break;

                case 'set_server_id_name':
                    {
                        await LockerUtils.process(
                            this.app,
                            session,
                            [DBInfo.create().init(E_DBType.SystemPlayer, player.server.serverId)],
                            async (datas: DBInfo[]) => {
                                const sysPlayer: SystemPlayer = datas[0].classData;
                                if (!sysPlayer) {
                                    return false;
                                }
                                //TODO 
                                sysPlayer.serverId = parseInt(ps[0]);
                                sysPlayer.serverName = ps[1];
                                return true;
                            },
                            null,
                            300,
                            E_TimeConfig.Second * 2,
                        );
                    }
                    break;

                case 'set_server_open_time':
                    {
                        const date = new Date(Date.now());
                        let idx = 0;

                        const year = ps.length <= idx ? date.getFullYear() : parseInt(ps[idx]);
                        idx++;
                        const month = ps.length <= idx ? date.getMonth() : (parseInt(ps[idx]) - 1);
                        idx++;
                        const day = ps.length <= idx ? date.getDate() : parseInt(ps[idx]);
                        idx++;
                        const hour = ps.length <= idx ? date.getHours() : parseInt(ps[idx]);
                        idx++;
                        const minus = ps.length <= idx ? 0 : parseInt(ps[idx]);
                        idx++;
                        const secs = ps.length <= idx ? 0 : parseInt(ps[idx]);

                        const ms = TimerUtils.getSpecialTime(year, month, day, hour, minus, secs);
                        player.server.createTime = ms;

                        //修改
                        {
                            await LockerUtils.process(
                                this.app,
                                session,
                                [DBInfo.create().init(E_DBType.SystemPlayer, player.server.serverId)],
                                async (datas: DBInfo[]) => {
                                    const sysPlayer: SystemPlayer = datas[0].classData;
                                    if (!sysPlayer) {
                                        return false;
                                    }
                                    sysPlayer.serverCreateTime = ms;
                                    return true;
                                },
                                null,
                                300,
                                E_TimeConfig.Second * 2,
                            );
                        }
                    }
                    break;


                case 'set_chapter':
                    {
                        const t = parseInt(ps[0]);
                        const id = parseInt(ps[1]);

                        switch (t) {
                            case E_BattleReportType.MainStage:
                                {
                                    await SDStage.gotoNewMaxStage(this.app, session, player, id, ITimer.getServerTime(), false);
                                }
                                break;

                            case E_BattleReportType.TrialTower:
                                {
                                    player.trialTower.stageId = id;
                                    player.trialTower.reachTime = ITimer.getServerTime();
                                }
                                break;

                            default:
                                {
                                    return ExceptionUtils.addMsgErrorInfo({
                                        c: 1,
                                        desc: '未知关卡类型'
                                    });
                                }
                                break;
                        }
                    }
                    break;

                case 'mail':
                    {
                        const id = parseInt(ps[0]);
                        const minus = ps.length > 1 ? parseInt(ps[1]) : 3;
                        const num = ps.length > 2 ? parseInt(ps[2]) : 1;

                        for (let i = 0; i < num; i++) {
                            const configId = id;
                            const config = CDMail.getData(configId);
                            let drop: SDDrop = null;

                            //掉落物品
                            if (config && config.drop > 0) {
                                const dropList = CEDrop.getDropConfigListByGroupId(player, config.drop, 1);
                                drop = SDDrop.create();
                                SDDrop.processDrop(player, dropList, drop);
                            }

                            //创建邮件
                            const mail = Mail.create();
                            {
                                mail.mailId = SDPlayer.getUniqueIndex(player, E_PlayerIncID.Mail);
                                player.mailBox.putMail(mail.mailId, mail);

                                mail.readed = false;
                                mail.rewardStatus = E_MailRewardStatus.None;
                                mail.createTime = ITimer.getServerTime();
                                mail.validTime = mail.createTime + E_TimeConfig.Minute * minus;     //3分钟
                                mail.mailFromType = E_MailFromType.Excel;
                                mail.configId = configId;
                            }

                            //给奖励
                            if (drop && drop.getDropCount() > 0) {
                                mail.rewardStatus = E_MailRewardStatus.Doing;
                                drop.processBuffAdded(player, E_DropFromType.Mail);
                                drop.copyToDropContent(player, mail.drop);
                            }

                            //释放资源
                            if (drop) {
                                drop.destroy();
                                drop = null;
                            }
                        }
                    }
                    break;

                case 'hangup_time':
                    {
                        const passTime = parseInt(ps[0]) * E_TimeConfig.Minute;
                        player.battleStage.hangUpRewardLastGetTime = nowTime - passTime;
                        player.battleStage.hangUpRewardUpdateTime = nowTime - E_TimeConfig.Minute;
                        player.battleStage.clearHangUpDropCountMap();
                        player.battleStage.hangUpConfigId = 0;
                    }
                    break;

                default:
                    return ExceptionUtils.addMsgErrorInfo({
                        c: 1,
                        desc: '暂未实现'
                    });
                    break;
            }


            //默认成功返回
            return {
                c: 0,
                drop: dropInfo,
            };
        });
    }
}