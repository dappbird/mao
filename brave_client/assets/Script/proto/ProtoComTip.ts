import { E_MsgCode } from "../data/defs/proto/E_MsgCode";
import { CDHandBook } from "../data/excel/CDHandBook";
import { CDItem } from "../data/excel/CDItem";
import { CDMission } from "../data/excel/CDMission";
import { CDMissionTrial } from "../data/excel/CDMissionTrial";
import { CDShop } from "../data/excel/CDShop";
import { CDShopGood } from "../data/excel/CDShopGood";
import { MyServer } from "../data/MyServer";
import { SDPet } from "../data/server/SDPet";
import { LanguageUtils } from "../utils/LanguageUtils";
import { SuspendTip } from "../wnds/com/SuspendTip";
import { ProtoUtils } from "./ProtoUtils";

/**
 * 协议通用提示
 */
export abstract class ProtoComTip {


    /**
     * 处理默认返回
     * @param code 
     * @param id 
     * @param errorId 
     * @param msg 
     */
    public static addComTip(code: number, id: number, errorId?: any, msg?: any): void {
        switch (code) {
            default:
                if (code && code !== ProtoUtils.PROTO_TIMEOUT_MSG_CODE) {
                    console.error('未添加默认的错误处理，code = ' + code);
                }
                break;

            case E_MsgCode.SqlError:
            case E_MsgCode.RedisError:
            case E_MsgCode.RpcErrpr:
                SuspendTip.add('服务器繁忙，请稍后重试');
                break;

            case E_MsgCode.UnLogin:
                SuspendTip.add('请先登陆');
                break;

            case E_MsgCode.ParamError:
                SuspendTip.add('处理失败，参数有误！');
                break;

            case E_MsgCode.SaveTimeoutOrError:
                SuspendTip.add('服务器繁忙，存储失败！');
                break;

            case E_MsgCode.ItemNotEnough:
                {
                    const config = CDItem.getData(id);
                    if (config) {
                        SuspendTip.add(LanguageUtils.getV(config.name) + '不足！');
                    }
                    else {
                        SuspendTip.add('物品' + id + '不足！');
                    }
                }
                break;

            case E_MsgCode.FuctionLocked:
                SuspendTip.add('功能' + id + '未解锁！');
                break;

            case E_MsgCode.ActiveUnOpen:
                SuspendTip.add('活动' + id + '未开启！');
                break;

            case E_MsgCode.PlayerLevelUnFit:
                SuspendTip.add('等级不足，需要玩家达到' + id + '级');
                break;

            case E_MsgCode.PlayerNotFind:
                SuspendTip.add('找不到玩家' + id + '!');
                break;

            case E_MsgCode.EquipNotFind:
                SuspendTip.add('找不到装备');
                break;

            case E_MsgCode.EquipConfigNotFind:
                SuspendTip.add('装备配置' + id + '未找到！');
                break;

            case E_MsgCode.EquipLevelConfigNotFind:
                SuspendTip.add('装备等级配置' + id + '未找到！');
                break;

            case E_MsgCode.EquipStrengthConfigNotFind:
                SuspendTip.add('装备强化配置' + id + '未找到！');
                break;

            case E_MsgCode.EquipChangeConfigNotFind:
                SuspendTip.add('装备转化配置' + id + '未找到！');
                break;

            case E_MsgCode.EquipUpgradeConfigNotFind:
                SuspendTip.add('装备升级配置' + id + '未找到！');
                break;

            case E_MsgCode.ItemConfigNotFind:
                SuspendTip.add('道具配置' + id + '未找到！');
                break;

            case E_MsgCode.ItemUseTypeNotFind:
                {
                    const itemConfig = CDItem.getData(id);
                    SuspendTip.add('道具' + (itemConfig ? LanguageUtils.getV(itemConfig.name) : id) + '使用方式' + (itemConfig ? itemConfig.useType : '') + '未实现！');
                }
                break;

            case E_MsgCode.ItemUseNumError:
                SuspendTip.add('道具使用数量不合法');
                break;

            case E_MsgCode.DropConfigNotFind:
                SuspendTip.add('掉落配置' + id + '未找到！');
                break;

            case E_MsgCode.DropChooseConfigNotFind:
                SuspendTip.add('可选掉落配置' + id + '未找到！');
                break;

            case E_MsgCode.StageConfigNotFind:
                SuspendTip.add('关卡配置' + id + '未找到！');
                break;

            case E_MsgCode.MonsterConfigNotFind:
                SuspendTip.add('关卡怪物配置' + id + '未找到！');
                break;

            case E_MsgCode.LotteryBaseConfigNotFind:
                SuspendTip.add('抽卡基础配置' + id + '未找到！');
                break;

            case E_MsgCode.LotteryDropConfigNotFind:
                SuspendTip.add('抽卡掉落配置' + id + '未找到！');
                break;

            case E_MsgCode.LotteryTimesNotEnough:
                SuspendTip.add('抽卡次数不足！');
                break;

            case E_MsgCode.PetNotFind:
                SuspendTip.add('宠物信息' + id + '未找到！');
                break;

            case E_MsgCode.PetConfigNotFind:
                SuspendTip.add('宠物配置信息' + (SDPet.getPetName(id, MyServer.sdPlayer) || id) + '未找到！');
                break;

            case E_MsgCode.PetLevelConfigNotFind:
                SuspendTip.add('宠物' + (SDPet.getPetName(id, MyServer.sdPlayer) || id) + '等级配置信息未找到未找到！');
                break;

            case E_MsgCode.PetEvolutionConfigNotFind:
                SuspendTip.add('宠物' + (SDPet.getPetName(id, MyServer.sdPlayer) || id) + '进阶配置信息未找到！');
                break;

            case E_MsgCode.PetAwakeConfigNotFind:
                SuspendTip.add('宠物' + (SDPet.getPetName(id, MyServer.sdPlayer) || id) + '觉醒配置信息未找到！');
                break;

            case E_MsgCode.BagFull:
                SuspendTip.add('玩家背包已满，请清理背包');
                break;

            case E_MsgCode.MailNotFind:
                SuspendTip.add('找不到邮件id = ' + id);
                break;

            case E_MsgCode.MailRewardGetted:
                SuspendTip.add('邮件奖励不可重复领取！');
                break;

            case E_MsgCode.MailDoNotHaveReward:
                SuspendTip.add('邮件无奖励！');
                break;

            case E_MsgCode.MailTimeout:
                SuspendTip.add('邮件已过期！');
                break;

            case E_MsgCode.SettingHeadIconConfigNotFound:
                SuspendTip.add('头像设置配置' + id + '未找到');
                break;

            case E_MsgCode.MissionConfigNotFind:
                SuspendTip.add('任务配置' + id + '未找到');
                break;

            case E_MsgCode.MissionNotOpen:
                {
                    const config = CDMission.getData(id);
                    if (config) {
                        SuspendTip.add('任务' + LanguageUtils.getV(config.name) + '未开启');
                    }
                    else {
                        SuspendTip.add('任务未开启');
                    }
                }
                break;

            case E_MsgCode.MissionNotComplete:
                {
                    const config = CDMission.getData(id);
                    if (config) {
                        SuspendTip.add('任务' + LanguageUtils.getV(config.name) + '未完成');
                    }
                    else {
                        SuspendTip.add('任务未完成');
                    }
                }
                break;

            case E_MsgCode.TalentConfigNotFind:
                SuspendTip.add('天赋配置' + id + '未找到');
                break;

            case E_MsgCode.PlayerVipLevelUnFit:
                SuspendTip.add('VIP等级未达到' + id + '级');
                break;

            case E_MsgCode.ShopConfigNotFind:
                SuspendTip.add('商城配置' + id + '未找到');
                break;

            case E_MsgCode.ShopGoodConfigNotFind:
                SuspendTip.add('商城商品配置' + id + '未找到');
                break;

            case E_MsgCode.ShopNotExist:
                {
                    const config = CDShop.getData(id);
                    SuspendTip.add('未找到' + LanguageUtils.getV(config.name));
                }
                break;

            case E_MsgCode.ShopNotSellGood:
                {
                    const config = CDShopGood.getData(id || 0);
                    if (config) {
                        SuspendTip.add('商城未出售' + LanguageUtils.getV(config.name));
                    }
                    else {
                        SuspendTip.add('商城未出售商品');
                    }
                }
                break;

            case E_MsgCode.ShopSellTimesLimit:
                {
                    const config = CDShopGood.getData(id);
                    SuspendTip.add(LanguageUtils.getV(config.name) + '最多出售' + errorId + '个');
                }
                break;

            case E_MsgCode.ShopFixedCanNotRefresh:
                {
                    const config = CDShop.getData(id);
                    SuspendTip.add(LanguageUtils.getV(config.name) + '不可刷新');
                }
                break;

            case E_MsgCode.ShopBuyTimesError:
                {
                    const config = CDShopGood.getData(id);
                    SuspendTip.add(LanguageUtils.getV(config.name) + '购买次数错误');
                }
                break;

            case E_MsgCode.ShopRefreshMax:
                {
                    const config = CDShop.getData(id);
                    SuspendTip.add(LanguageUtils.getV(config.name) + '不能再刷了');
                }
                break;

            case E_MsgCode.HandBookConfigNotFound:
                SuspendTip.add('图鉴配置' + id + '未找到');
                break;

            case E_MsgCode.HandBookUndo:
                {
                    const config = CDHandBook.getData(id);
                    SuspendTip.add('未获得图鉴' + (config ? LanguageUtils.getV(config.name) : id));
                }
                break;

            case E_MsgCode.HandBookDone:
                {
                    const config = CDHandBook.getData(id);
                    SuspendTip.add('已领取图鉴' + (config ? LanguageUtils.getV(config.name) : id) + '的奖励');
                }
                break;

            case E_MsgCode.MissionTrialConfigNotFind:
                {
                    SuspendTip.add('新兵试炼配置未找到 id = ' + id);
                }
                break;

            case E_MsgCode.MissionTrialDoneRewardGetted:
                {
                    const config = CDMissionTrial.getData(id);
                    SuspendTip.add('已领取过' + (config ? LanguageUtils.getV(config.name) : id) + '的奖励');
                }
                break;

            case E_MsgCode.BattleNotFound:
                {
                    SuspendTip.add('找不到战斗数据');
                }
                break;

            case E_MsgCode.BattleRecordNotFound:
                {
                    SuspendTip.add('找不到战斗记录');
                }
                break;

            case E_MsgCode.BattleSpeedError:
                {
                    SuspendTip.add('播放速度设置不合理');
                }
                break;

            case E_MsgCode.BattleSpeedTypeError:
                {
                    SuspendTip.add('当前战斗不可设置播放速度');
                }
                break;

            case E_MsgCode.BattleNotBelongYou:
                {
                    SuspendTip.add('无法获取自己未参与的战斗数据');
                }
                break;

            case E_MsgCode.BattleVerifyError:
                {
                    SuspendTip.add('战斗验证失败，请勿修改数据');
                }
                break;

            case E_MsgCode.ArenaRefreshCD:
                {
                    SuspendTip.add('刷新还在冷却中');
                }
                break;

            case E_MsgCode.ArenaReelBuyMaxLimit:
                {
                    SuspendTip.add('不好意思，挑战卷轴已售罄');
                }
                break;

            case E_MsgCode.ArenaBattleRecordSaveFaild:
                {
                    SuspendTip.add('竞技场战斗记录存储失败');
                }
                break;

            case E_MsgCode.RandomEventShopUnOpen:
                {
                    if (msg.i) {
                        const config = CDShop.getData(msg.i);
                        if (config) {
                            SuspendTip.add(LanguageUtils.getV(config.name) + '未开启');
                            break;
                        }
                    }
                    SuspendTip.add('商城未开启');
                }
                break;

            case E_MsgCode.RandomEventGameCanNotSoFast:
                {
                    SuspendTip.add('游戏手速超过人体极限');
                }
                break;

            case E_MsgCode.RandomEventNotFound:
                {
                    SuspendTip.add('找不到随机事件');
                }
                break;

            case E_MsgCode.RandomEventNotActive:
                {
                    SuspendTip.add('事件还未激活');
                }
                break;

            case E_MsgCode.RandomEventMissionRecved:
                {
                    SuspendTip.add('不需要重复接受相同的任务');
                }
                break;

            case E_MsgCode.ChatSendTooQuick:
                {
                    SuspendTip.add('发言太频繁了哦，再等等');
                }
                break;

            case E_MsgCode.ChatChannelNotFound:
                {
                    SuspendTip.add('不好意思，聊天频道不存在');
                }
                break;

            // case :
            //     break;
        }
    }
}
