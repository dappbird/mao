import { IAsync } from "../../api/event/IAsync";
import { Loader } from "../../api/io/Loader";
import { Button } from "../../api/nodes/button/Button";
import { NodeUtils } from "../../api/nodes/utils/NodeUtils";
import { ScrollViewUtils } from "../../api/nodes/utils/ScrollViewUtils";
import { ITimer } from "../../api/timer/ITimer";
import { TimerUtils } from "../../api/timer/TimerUtils";
import { CDItem } from "../../data/excel/CDItem";
import { CDMail } from "../../data/excel/CDMail";
import { E_ItemType } from "../../data/defs/item/E_ItemType";
import { MyServer } from "../../data/MyServer";
import { Mail } from "../../data/struct/Mail";
import { Proto } from "../../proto/Proto";
import { ComItemNodeUtils } from "../../utils/ComItemNodeUtils";
import { LanguageUtils } from "../../utils/LanguageUtils";
import { PrefabUIWnd } from "../com/PrefabUIWnd";
import { WndMailDetails } from "./WndMailDetails";
import { MailBox } from "../../data/struct/MailBox";
import { E_MailType } from "../../data/defs/mail/E_MailType";
import { WndConfirmDialog } from "../com/WndConfirmDialog";
import { WndGetReward } from "../com/WndGetReward";

/**更新按钮状态 */
export enum Mails_Update_Btn {
    update = 'Mails_Update_Btn',
};
/**
 * 邮件
 */
export class WndMail extends PrefabUIWnd {
    /**
     * 初始化窗体
     */
    public init(): void {
        this.loadUIPrefab('mail/mail');
    }

    /**
     * ui初始化
     * @param node 
     */
    protected initPrefabUI(node: cc.Node): void {
        NodeUtils.touchNodesOutside([node], this);

        let mails = MyServer.sdPlayer.mailBox.getMailValues();
        // 一键领取  
        const getBtn = NodeUtils.getChildByName(node, 'get');
        Button.addDefaultListener(getBtn, () => {
            if (!this.isRecMailOne()) {
                return;
            }
            IAsync.on(Proto.reqMailGetRewardOneKey(), this, (code: number, drop: string, bagFull: boolean) => {
                // if (bagFull) {
                //     return;
                // }
                if (0 === code) {
                    WndGetReward.open(drop);
                    // SuspendTip.add('领取成功');
                    updateBtnState();
                }
                return true;
            });
        });

        // 一键删除
        const delBtn = NodeUtils.getChildByName(node, 'delete');
        Button.addDefaultListener(delBtn, () => {
            if (!this.isDelMailOne()) {
                return;
            }
            let title = LanguageUtils.getV(5200407);
            let des = LanguageUtils.getV(909);
            WndConfirmDialog.open(title, des, (type: number) => {
                if (type == 1) {
                    if (mails.length > 0) {
                        IAsync.on(Proto.reqMailDelOneKey(), this, (code: number) => {
                            if (0 === code) {
                                // SuspendTip.add('删除成功');
                                updateBtnState();
                            }
                            return true;
                        });
                    }
                }
            })

        });
        /**更新按钮状态 */
        let updateBtnState = () => {
            getBtn.gray = !this.isRecMailOne();
            delBtn.gray = !this.isDelMailOne();
            if (mails.length <= 0) {
                this.emptyMail();
            }
        }
        /**更新按钮状态 */
        IAsync.on(Mails_Update_Btn.update, this, () => {
            updateBtnState()

        })
        updateBtnState();
        if (mails.length !== 0) {
            this.initScrollView();
        }
        //标题
        NodeUtils.getChildByName(node, 'title').getComponent(cc.Label).string = LanguageUtils.getV(901);
    }

    /**是否可以一键领取 */
    private isRecMailOne(): boolean {
        let mails = MyServer.sdPlayer.mailBox.getMailValues();
        for (let i = 0; i < mails.length; ++i) {
            if (mails[i].rewardStatus == 1) {
                return true;
            }
        }
        return false;
    }
    /**是否可以一键删除*/
    private isDelMailOne(): boolean {
        let mails = MyServer.sdPlayer.mailBox.getMailValues();
        for (let i = 0; i < mails.length; ++i) {
            if (this.isReaded(mails[i])) {
                return true;
            }
        }
        return false;
    }

    /**
     * 初始化scrollview
     */
    private initScrollView() {
        const scrollRoot = NodeUtils.getChildByName(this.prefabUINode, 'scroll_view_root');
        const cell = NodeUtils.getChildByName(this.prefabUINode, 'cell');
        const icon = NodeUtils.getChildByName(this.prefabUINode, 'wupinkuang_01');
        let idList = [];
        let mails = this.getIDList(idList, MyServer.sdPlayer.mailBox.getMailValues());
        let count = 0;
        //开始创建列表
        const getCellTypeID = (idx: number, typeID: number[]) => {
            if (idx >= 0) {
                typeID[0] = 1;
                typeID[1] = idList[idx];
            }
            else {
                typeID[0] = -1;
                typeID[1] = -1;
            }
        };
        //奖励数据显示
        const addShow = (type: E_ItemType, id: number, num: number, cell: cc.Node, level?: number) => {
            if (count >= 6) {
                return;
            }
            const item = NodeUtils.instantiate(icon);
            const reward_layout = NodeUtils.getChildByName(cell, 'content1');
            const lv = NodeUtils.getChildByName(item, 'lv1');
            reward_layout.addChild(item);
            ComItemNodeUtils.updateInfo(type, id, item, undefined, 0, false, true, num);
            item.active = true;
            lv.active = level > 0;
            if (level > 0) {
                lv.getComponent(cc.Label).string = 'Lv.' + level;
            }
            count++;
        };


        const updateCell = (type: number, id: number, cell: cc.Node, cellIdx: number) => {
            count = 0;
            const reward_layout = NodeUtils.getChildByName(cell, 'content1');
            reward_layout.removeAllChildren();
            //邮件数据
            let mail = mails[cellIdx];
            let config = CDMail.getData(mail.configId);

            //标题
            const title = cell.getChildByName('title');
            title.getComponent(cc.Label).string = LanguageUtils.getV(config.title);

            //过期时间
            const expire = cell.getChildByName('expire');
            let expireTime = mail.validTime - ITimer.getServerTime();
            expire.getComponent(cc.Label).string = this.getTimeTypeDes(expireTime, 0);

            //发送时间
            const time = cell.getChildByName('time');
            time.getComponent(cc.Label).string = this.getTimeTypeDes(ITimer.getServerTime() - mail.createTime, 1);
            //邮件状态图片
            let readStatusNode = cell.getChildByName('icon1');
            Loader.loadDynamicSprite(readStatusNode, 'images/youjian/' + (this.isReaded(mail) ? 'youjian_kai' : 'youjian_guan'));

            //奖励
            const drop = mail.drop;
            if (drop.getItemKeys().length > 0) {
                const ks = drop.getItemKeys();
                const vs = drop.getItemValues();
                for (let i = 0, len = ks.length; i < len; i++) {
                    const config = CDItem.getData(ks[i]);
                    if (config) {
                        addShow(config.itemType, ks[i], vs[i], cell);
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
                            addShow(config.itemType, config.id, 1, cell, equip.level);
                        }
                    }
                }
            }
            //点击邮件
            Button.addDefaultListener(cell.getChildByName('clickNode'), () => {
                if (!mail.readed) {
                    IAsync.on(Proto.reqMailRead(mail.mailId), this, (code: number) => {
                        if (0 === code) {
                            //  ctrl.updateAll();
                        }
                        return true;
                    });
                }
                WndMailDetails.open(mail);
            })
        }
        const ctrl = ScrollViewUtils.createCells(scrollRoot, cell, getCellTypeID, updateCell, true, { rowColSize: 1, cellDy: 0, paddingTop: 0, paddingDown: 0 });
        ctrl.resetCapacity(idList.length);
        //更新列表
        let reSetList = () => {
            idList.length = 0;
            mails = this.getIDList(idList, MyServer.sdPlayer.mailBox.getMailValues());
            ctrl.resetCapacity(idList.length);
            ctrl.updateAll();
        }

        //邮件数据更新监听
        IAsync.on(Mail.TOTAL_EVENT_ID, this, () => {
            reSetList();
        });
        //邮箱数据更新监听
        IAsync.on(MailBox.TOTAL_EVENT_ID, this, () => {
            reSetList();
        });

    }
    /**邮件是否已读 */
    private isReaded(mail: Mail): boolean {
        let type = mail.mailType;
        if (type == E_MailType.UnKnown && mail.readed) {
            return true;
        }
        if (type == E_MailType.BagFull && mail.readed && mail.rewardStatus == 2) {
            return true
        }
        if (type == E_MailType.WorldBossRank && mail.readed && mail.rewardStatus == 2) {
            return true;
        }
        return false;
    }

    //ID列表赋值
    private getIDList(idList: number[], mails: Mail[]): Mail[] {
        let targetMails: Mail[] = [];
        let alMail: Mail[] = [];
        let compare = () => {
            return (a, b) => {
                let v1 = a.createTime;
                let v2 = b.createTime;
                return v2 - v1;
            }
        }
        for (let i = 0; i < mails.length; ++i) {
            if (this.isReaded(mails[i])) {
                alMail.push(mails[i]);
            } else {
                targetMails.push(mails[i]);
            }
        }
        targetMails.sort(compare())
        if (alMail.length > 0) {
            alMail.sort(compare());
            for (let i = 0; i < alMail.length; ++i) {
                targetMails.push(alMail[i])
            }
        }
        for (let i = 0; i < targetMails.length; ++i) {
            idList.push(targetMails[i].mailId);
        }
        return targetMails;
    }

    /**
     * 空邮件
     */
    private emptyMail() {
        // title
        const empty = NodeUtils.getChildByName(this.prefabUINode, 'empty');
        empty.active = true

        const scrollRoot = NodeUtils.getChildByName(this.prefabUINode, 'scroll_view_root');
        const cell = NodeUtils.getChildByName(this.prefabUINode, 'cell');
        scrollRoot.active = cell.active = false
    }

    /**获取指定类型的时间描述
     * 
     * @param time 
     * @param type  显示类型
     */
    private getTimeTypeDes(time: number, type: number): string {
        let day = TimerUtils.getTimeArray(time)[0];
        let hour = TimerUtils.getTimeArray(time)[1];
        let min = TimerUtils.getTimeArray(time)[2];
        if (day > 0 && day < 15) {
            let strKey = type == 0 ? 905 : 908;
            let timeLabDesc = LanguageUtils.getV(strKey);
            timeLabDesc = timeLabDesc.replace('%s', day + '');
            return timeLabDesc;
        } else if (hour > 0 && day < 3) {
            let strKey = type == 0 ? 904 : 907;
            let timeLabDesc = LanguageUtils.getV(strKey);
            timeLabDesc = timeLabDesc.replace('%s', hour + '');
            return timeLabDesc;
        } else if (day <= 0 && hour <= 0) {
            let strKey = type == 0 ? 903 : 906;
            let timeLabDesc = LanguageUtils.getV(strKey);
            timeLabDesc = timeLabDesc.replace('%s', min + '');
            return timeLabDesc;
        }

    }

    onOneKeyGet() { }

    onOneKeyDel() { }
}