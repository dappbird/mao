import { IAsync } from "../../api/event/IAsync";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { ITimer } from "../../api/timer/ITimer";
import { TimerUtils } from "../../api/timer/TimerUtils";
import { CDItem } from "../../data/excel/CDItem";
import { CDMail } from "../../data/excel/CDMail";
import { E_ItemType } from "../../data/defs/item/E_ItemType";
import { DropContent } from "../../data/struct/DropContent";
import { Mail } from "../../data/struct/Mail";
import { Proto } from "../../proto/Proto";
import { ComItemNodeUtils } from "../../utils/ComItemNodeUtils";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { WndGetReward } from "../com/WndGetReward";
import { E_MailRewardStatus } from "../../data/defs/mail/E_MailRewardStatus";
import { E_MailType } from "../../data/defs/mail/E_MailType";
import { Mails_Update_Btn } from "./WndMail";

/**
 * 邮件内容
 */
export class WndMailDetails extends PrefabUIWnd {

    /**配置数据 */
    private configDt: CDMail;
    /**邮件数据 */
    private mailDt: Mail;
    /**
     * 初始化窗体
     */
    public init(mailDt: Mail): void {
        this.configDt = CDMail.getData(mailDt.configId);
        this.mailDt = mailDt;
        this.loadUIPrefab('mail/mail_details');
    }


    //领取按钮状态
    private setBtnStatus(btn: cc.Node) {
        let sureTitle = btn.getChildByName('word');
        let dropStatu = this.mailDt.rewardStatus;
        if (dropStatu === E_MailRewardStatus.None) {
            sureTitle.getComponent(cc.Label).string = LanguageUtils.getV(912);
        } else if (dropStatu === E_MailRewardStatus.Doing) {
            sureTitle.getComponent(cc.Label).string = LanguageUtils.getV(603);
        } else if (dropStatu === E_MailRewardStatus.Done) {
            sureTitle.getComponent(cc.Label).string = LanguageUtils.getV(911);
            Button.removeDefaultListener(btn);
            btn.gray = true;
        }
    }

    /**
     * ui初始化
     * TODO: 显示实际内容
     * @param node 
     */
    protected initPrefabUI(node: cc.Node): void {
        NodeUtils.touchNodesOutside([node], this);
        let titile = LanguageUtils.getV(this.configDt.title);
        let content = LanguageUtils.getV(this.configDt.content);
        if (this.mailDt.mailType == E_MailType.WorldBossRank) {
            let paramArr = this.mailDt.param.split(',');
            let num = (+paramArr[0] >= 0) && paramArr[0] != '' ? +paramArr[0] + 1 : '';
            content = content.replace('%s', num.toString());
        } else if (this.mailDt.mailType == E_MailType.ArenaRank) {
            let paramArr = this.mailDt.param.split(',');
            let num = (+paramArr[0] >= 0) && paramArr[0] != '' ? +paramArr[0] + 1 : '';
            content = content.replace('%s', num.toString());
        }

        let sender = LanguageUtils.getV(this.configDt.addresser);
        let createTime = this.mailDt.createTime;
        let drop = this.mailDt.drop;
        this.initMailDetails(titile, content, sender, createTime, drop);
    }

    /**获取指定类型的时间描述
     * 
     * @param time 
     */
    private getTimeType(time: number): string {
        let day = TimerUtils.getTimeArray(time)[0];
        let hour = TimerUtils.getTimeArray(time)[1];
        let min = TimerUtils.getTimeArray(time)[2];
        if (day > 0 && day < 15) {
            let timeLabDesc = LanguageUtils.getV(908);
            timeLabDesc = timeLabDesc.replace('%s', day + '');
            return timeLabDesc;
        } else if (hour > 0 && day < 3) {
            let timeLabDesc = LanguageUtils.getV(907);
            timeLabDesc = timeLabDesc.replace('%s', hour + '');
            return timeLabDesc;
        } else if (day <= 0 && hour <= 0) {
            let timeLabDesc = LanguageUtils.getV(906);
            timeLabDesc = timeLabDesc.replace('%s', min + '');
            return timeLabDesc;
        }

    }

    /**邮件信息初始化
     * 
     * @param title 
     * @param content 
     * @param sender 
     * @param time 
     * @param drop 
     */
    private initMailDetails(title: string, content: string, sender: string, time: number, drop: DropContent) {
        // title
        let titleLab = cc.find('biaoti/title', this.prefabUINode)
        titleLab.getComponent(cc.Label).string = title
        let contentLab = NodeUtils.getChildByName(this.prefabUINode, 'lab')
        let senderLab = NodeUtils.getChildByName(this.prefabUINode, 'sender')
        let timeLab = NodeUtils.getChildByName(this.prefabUINode, 'time')
        let icon = NodeUtils.getChildByName(this.prefabUINode, 'wupinkuang_01');
        let sureBtn = NodeUtils.getChildByName(this.prefabUINode, 'sure');
        let rewardNode = NodeUtils.getChildByName(this.prefabUINode, 'reward');
        let scroll_view_root = NodeUtils.getChildByName(this.prefabUINode, 'scroll_view_root');
        //内容
        contentLab.getComponent(cc.Label).string = content;
        senderLab.getComponent(cc.Label).string = LanguageUtils.getV(910) + sender;

        let timeLabDesc = this.getTimeType(ITimer.getServerTime() - time);
        timeLab.getComponent(cc.Label).string = timeLabDesc;
        contentLab.getComponent(cc.Label).overflow = cc.Label.Overflow.RESIZE_HEIGHT;
        //无奖励时布局修改
        if (this.mailDt.rewardStatus === E_MailRewardStatus.None) {
            rewardNode.active = false;
            scroll_view_root.height = 600;
        }

        //领取奖励
        Button.addDefaultListener(sureBtn, () => {
            if (this.mailDt.rewardStatus === E_MailRewardStatus.Doing) {
                IAsync.on(Proto.reqMailGetReward(this.mailDt.mailId), this, (code: number, drop: string, ids: number, bagFull: boolean) => {
                    if (0 === code) {
                        WndGetReward.open(drop);
                        sureBtn.gray = true;
                        Button.removeDefaultListener(sureBtn);

                    }
                    return true;
                });
            } else {
                this.close();
            }
            IAsync.dispatch(Mails_Update_Btn.update);
        })
        this.setBtnStatus(sureBtn);

        if (drop) {
            //奖励数据显示
            const content = NodeUtils.getChildByName(this.prefabUINode, 'contenticon');
            const addShow = (type: E_ItemType, id: number, num: number, level?: number) => {
                const item = NodeUtils.instantiate(icon);
                content.addChild(item);
                ComItemNodeUtils.updateInfo(type, id, item, undefined, -1, false, true, num);
                const lv = NodeUtils.getChildByName(item, 'lv1');
                lv.active = level > 0;
                if (level > 0) {
                    lv.getComponent(cc.Label).string = 'Lv.' + level;
                }
                item.active = true;
            };
            if (drop.getItemKeys().length > 0) {
                const ks = drop.getItemKeys();
                const vs = drop.getItemValues();
                for (let i = 0, len = ks.length; i < len; i++) {
                    const config = CDItem.getData(ks[i]);
                    if (config) {
                        addShow(config.itemType, ks[i], vs[i]);
                    }
                }
            }

            /**武器数量叠加数据 */
            {
                if (drop.getEquipValues().length > 0) {
                    let equipList = drop.getEquipValues();
                    for (let i = 0; i < equipList.length; ++i) {
                        let equip = equipList[i];
                        let config = CDItem.getData(equip.configId);
                        if (config) {
                            addShow(config.itemType, config.id, 1, equip.level);
                        }
                    }
                }
            }
        }
    }
}