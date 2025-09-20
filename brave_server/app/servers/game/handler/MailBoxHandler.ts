import { Application, BackendSession } from "pinus";
import { E_DropFromType } from "../../../data/defs/item/E_DropFromType";
import { E_MailRewardStatus } from "../../../data/defs/mail/E_MailRewardStatus";
import { E_MsgCode } from "../../../data/defs/proto/E_MsgCode";
import { CDMail } from "../../../data/excel/CDMail";
import { SDBag } from "../../../data/server/SDBag";
import { SDDrop } from "../../../data/server/SDDrop";
import { SDMailBox } from "../../../data/server/SDMailBox";
import { SDPlayer } from "../../../data/server/SDPlayer";
import { Mail } from "../../../data/struct/Mail";
import { Player } from "../../../data/struct/Player";
import { ExceptionUtils } from "../../../utils/ExceptionUtils";


export default function (app: Application) {
    return new MailBoxHandler(app);
}


/**
 * 邮箱
 */
export class MailBoxHandler {
    constructor(private app: Application) {
    }


    /**
     * 读取邮件详情
     * @param msg 
     * @param session 
     * @returns 
     */
    public async mailConfig(msg: any, session: BackendSession) {
        const ids: number[] = msg.ids;

        //TODO


        return {
            c: 0
        };
    }


    /**
     * 更新邮件信息
     * @param msg 
     * @param session 
     * @returns 
     */
    public async update(msg: any, session: BackendSession) {
        return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {

            SDMailBox.delTimeoutMail(player);

            return {
                c: 0
            };
        });
    }


    /**
    * 读取邮件
    * @param msg 
    * @param session 
    * @returns 
    */
    public async read(msg: any, session: BackendSession) {
        const id: number = msg.id;
        return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {
            SDMailBox.delTimeoutMail(player);
            //找不到邮件
            const mail = player.mailBox.getMail(id);
            if (!mail) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.MailNotFind,
                    i: id
                });
            }

            mail.readed = true;

            return {
                c: 0
            };
        });
    }


    /**
     * 领取奖励
     * @param msg 
     * @param session 
     * @returns 
     */
    public async getReward(msg: any, session: BackendSession) {

        const id: number = msg.id;

        return await SDPlayer.lockSelfProcess(this.app, session, async (player: Player) => {
            SDMailBox.delTimeoutMail(player);

            const r = SDMailBox.checkGetRewardStatus(player, id, true);
            if (0 !== r) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: r,
                    i: id
                });
            }

            const mail = player.mailBox.getMail(id);
            const drop = SDMailBox.givePlayerMailDrop(player, mail);
            const dropInfo = SDDrop.giveDropToPlayer(player, drop, E_DropFromType.Mail);

            return {
                c: 0,
                drop: dropInfo
            };
        });
    }


    /**
     * 能否一键领取
     * @param mail 
     * @returns 
     */
    private async getRewardOneKeyCheck(mail: Mail) {
        if (!mail
            || E_MailRewardStatus.Doing !== mail.rewardStatus) {
            return false;
        }

        const config: CDMail = await SDMailBox.getMailConfig(mail.mailFromType, mail.configId);
        if (!config || 1 === config.mandatoryReading) {
            return false;
        }

        return true;
    }


    /**
     * 一键领取
     * @param msg 
     * @param session 
     * @returns 
    */
    public async getRewardOneKey(msg: any, session: BackendSession) {

        const mailIds: number[] = msg.ids;

        return await SDPlayer.lockSelfProcess(this.app, session, async (player: Player) => {
            SDMailBox.delTimeoutMail(player);

            const list: Mail[] = [];

            //筛选符合条件的邮件
            if (mailIds) {
                for (let i = mailIds.length - 1; i >= 0; i--) {
                    const mail = player.mailBox.getMail(mailIds[i]);
                    const r = await this.getRewardOneKeyCheck(mail);
                    if (r) {
                        list.push(mail);
                    }
                }
            }
            else {
                const vs = player.mailBox.getMailValues();
                for (let i = vs.length - 1; i >= 0; i--) {
                    const mail = vs[i];
                    const r = await this.getRewardOneKeyCheck(mail);
                    if (r) {
                        list.push(mail);
                    }
                }
            }

            //依次领取奖励
            const drop = SDDrop.create();
            const mailGettedIds: number[] = [];
            for (let i = list.length - 1; i >= 0; i--) {
                const mail = list[i];
                mailGettedIds.push(mail.mailId);
                SDMailBox.givePlayerMailDrop(player, mail, drop);
            }

            const dropInfo = SDDrop.giveDropToPlayer(player, drop);
            const bagFull = SDBag.isBagFull(player);

            return {
                c: 0,
                ids: mailGettedIds,
                bagFull: bagFull,
                drop: dropInfo
            };
        });
    }


    /**
     * 一键删除
     * @param msg 
     * @param session 
     * @returns 
     */
    public async delOneKey(msg: any, session: BackendSession) {

        const ids: number[] = msg.ids;
        const delIds: number[] = [];

        const r = await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {
            SDMailBox.delTimeoutMail(player);

            const mb = player.mailBox;
            const delMail = (mail: Mail) => {
                if (!mail
                    || !mail.readed
                    || mail.rewardStatus === E_MailRewardStatus.Doing) {
                    return;
                }
                delIds.push(mail.mailId);
                mb.removeMail(mail.mailId);
                mail.destroy();
            };

            if (ids) {
                for (let i = ids.length - 1; i >= 0; i--) {
                    delMail(mb.getMail(ids[i]));
                }
            }
            else {
                const vs = mb.getMailValues();
                for (let i = vs.length - 1; i >= 0; i--) {
                    delMail(vs[i]);
                }
            }

            return {
                c: 0,
                ids: delIds
            };
        });

        return r;
    }
}