import { Application } from "pinus";
import { ITimer } from "../../api/timer/ITimer";
import { E_TimeConfig } from "../defs/com/E_TimeConfig";
import { E_DropFromType } from "../defs/item/E_DropFromType";
import { E_MailConfig } from "../defs/mail/E_MailConfig";
import { E_MailFromType } from "../defs/mail/E_MailFromType";
import { E_MailId } from "../defs/mail/E_MailID";
import { E_MailRewardStatus } from "../defs/mail/E_MailRewardStatus";
import { E_MailType } from "../defs/mail/E_MailType";
import { E_PlayerIncID } from "../defs/player/E_PlayerIncID";
import { E_MsgCode } from "../defs/proto/E_MsgCode";
import { CDMail } from "../excel/CDMail";
import { DropContent } from "../struct/DropContent";
import { Mail } from "../struct/Mail";
import { Player } from "../struct/Player";
import { SDBag } from "./SDBag";
import { SDDrop } from "./SDDrop";
import { SDPlayer } from "./SDPlayer";

/**预创建 */
const PRE_GENERAL_REWARD_CONFIG = { preGenerate: true };


/**
 * 数据-邮箱
 */
export abstract class SDMailBox {


    /**
     * 获取更新倒计时
     * @param player 
     * @param now 
     * @returns 
     */
    public static getUpdateCountDown(player: Player, now = ITimer.getServerTime()): number {
        const vs = player.mailBox.getMailValues();
        let delay = 0;
        for (let i = vs.length - 1; i >= 0; i--) {
            const mail = vs[i];
            if (mail.validTime > 0) {
                const d = mail.validTime - now;
                if (d <= 0) {
                    return -1;
                }
                if (d < delay) {
                    delay = d;
                }
            }
        }
        return delay;
    }


    /**
     * 是否有装备可以放到背包中
     * @param player 
     * @returns 
     */
    public static isHaveEquipCanMoveToBag(player: Player, now = ITimer.getServerTime()): boolean {
        if (!SDBag.isBagFull(player)) {
            const vs = player.mailBox.getMailValues();
            for (let i = vs.length - 1; i >= 0; i--) {
                const mail = vs[i];
                if (mail.rewardStatus !== E_MailRewardStatus.Doing) {
                    continue;
                }
                if (mail.validTime > 0 && mail.validTime < now) {
                    continue;
                }
                const dc = mail.drop;
                if (dc.getEquipKeys().length > 0) {
                    return true;
                }
            }
        }

        return false;
    }


    /**
     * 只包含装备
     * @param mail 
     * @returns 
     */
    public static isOnlyContainsEquip(mail: Mail): boolean {

        if (!mail || !mail.drop) {
            return false;
        }

        const drop = mail.drop;
        if (drop.getItemKeys().length > 0
            || drop.getPetKeys().length > 0) {
            return false;
        }

        return true;
    }


    //client-export-end (客户端以下代码不导出)


    /**
     * 获取邮件配置
     * @param type 
     * @param id 
     * @returns 
     */
    public static async getMailConfig(mailFromType: E_MailFromType, id: number) {
        let config: CDMail = null;

        //TODO

        switch (mailFromType) {
            case E_MailFromType.Excel:
                config = CDMail.getData(id);
                break;

            default:
                {

                }
                break;
        }

        return config;
    }


    /**
     * 初始化
     * @param app 
     * @param player 
     */
    public static createInit(app: Application, player: Player): void {

    }


    /**
     * 登录
     * @param app 
     * @param player 
     */
    public static processLogin(app: Application, player: Player): void {
        this.delTimeoutMail(player);
    }


    /**
     * 删除过期邮件
     * @param player 
     */
    public static delTimeoutMail(player: Player): void {
        const now = ITimer.getServerTime();
        const mb = player.mailBox;
        const vs = mb.getMailValues();

        for (let i = vs.length - 1; i >= 0; i--) {
            const mail = vs[i];
            if (mail.validTime > 0 && mail.validTime <= now) {
                mb.removeMail(mail.mailId);
            }
        }
    }


    /**
     * 给玩家邮件奖励
     * @param player 
     * @param mail 
     * @param drop
     */
    public static givePlayerMailDrop(player: Player, mail: Mail, drop = SDDrop.create()): SDDrop {
        if (!SDDrop.isDropContentEmpty(mail.drop)) {
            drop.addFromDropContent(player, mail.drop);
        }
        mail.readed = true;
        if (E_MailRewardStatus.Doing === mail.rewardStatus) {
            mail.rewardStatus = E_MailRewardStatus.Done;
        }
        return drop;
    }


    /**
     * 设置邮件奖励
     * @param player 
     * @param mail 
     * @param dropId 
     * @param times 
     */
    public static setMailDrop(
        player: Player,
        mail: Mail,
        dropId: number,
        times = 1
    ): void {
        const dc = SDDrop.givePlayerDefaultDrop(player, dropId, times, E_DropFromType.Common, PRE_GENERAL_REWARD_CONFIG);
        mail.drop.parse(dc);
    }


    /**
     * 检测邮件领取奖励状态
     * @param player 
     * @param mailId 
     * @param checkBagFull 检测背包状态
     */
    public static checkGetRewardStatus(player: Player, mailId: number, checkBagFull: boolean): E_MsgCode {
        const mail = player.mailBox.getMail(mailId);
        if (!mail) {
            return E_MsgCode.MailNotFind;
        }

        //邮件无奖励
        if (E_MailRewardStatus.None === mail.rewardStatus) {
            return E_MsgCode.MailDoNotHaveReward;
        }

        //奖励已领取
        if (E_MailRewardStatus.Done === mail.rewardStatus) {
            return E_MsgCode.MailRewardGetted;
        }

        //邮件已过期
        if (mail.validTime > 0 && mail.validTime < ITimer.getServerTime()) {
            return E_MsgCode.MailTimeout;
        }

        //背包已满
        if (checkBagFull
            && SDBag.isBagFull(player)
            && this.isOnlyContainsEquip(mail)) {
            return E_MsgCode.BagFull;
        }

        return 0;
    }


    /**
     * 产生背包已满的邮件
     * @param player 
     * @param dropContent 
     */
    public static createBagFullEmail(player: Player, dropContent: DropContent): Mail {
        if (SDDrop.isDropContentEmpty(dropContent)) {
            return null;
        }

        const mail = Mail.create();
        {
            mail.mailId = SDPlayer.getUniqueIndex(player, E_PlayerIncID.Mail);
            player.mailBox.putMail(mail.mailId, mail);

            mail.mailType = E_MailType.BagFull;
            mail.readed = false;
            mail.rewardStatus = E_MailRewardStatus.Doing;
            mail.createTime = ITimer.getServerTime();
            mail.validTime = mail.createTime + E_TimeConfig.Day * E_MailConfig.TimeoutMaxDay;
            mail.mailFromType = E_MailFromType.Excel;
            mail.configId = E_MailId.BagFull;
            mail.param = '' + E_MailId.BagFull;
        }

        SDDrop.moveDropContent(mail.drop, dropContent);

        return mail;
    }
}