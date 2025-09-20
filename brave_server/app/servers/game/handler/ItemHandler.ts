import { Application, BackendSession, getLogger } from "pinus";
import { ITimer } from "../../../api/timer/ITimer";
import { E_ItemID } from "../../../data/defs/item/E_ItemID";
import { E_ItemUseType } from "../../../data/defs/item/E_ItemUseType";
import { E_MsgCode } from "../../../data/defs/proto/E_MsgCode";
import { CDItem } from "../../../data/excel/CDItem";
import { CDStage } from "../../../data/excel/CDStage";
import { CEDrop } from "../../../data/excel_extend/CEDrop";
import { SDDrop } from "../../../data/server/SDDrop";
import { SDItem } from "../../../data/server/SDItem";
import { SDPlayer } from "../../../data/server/SDPlayer";
import { Player } from "../../../data/struct/Player";
import { ExceptionUtils } from "../../../utils/ExceptionUtils";



export default function (app: Application) {
    return new ItemHandler(app);
}


/**
 * 道具协议入口
 */
export class ItemHandler {
    constructor(private app: Application) {

    }


    /**
    * 使用
    * @param msg 
    * @param session 
    * @returns 
    */
    public async use(msg: any, session: BackendSession) {

        const itemId: number = msg.item_id;
        const selList: number[] = msg.sel_list;
        let useNum: number = msg.use_num || 0;

        return await SDPlayer.lockSelfProcess(this.app, session, (player: Player) => {
            //物品配置
            const itemConfig = CDItem.getData(itemId);
            if (!itemConfig) {
                return ExceptionUtils.addMsgErrorInfo({
                    c: E_MsgCode.ItemConfigNotFind,
                    i: itemId
                });
            }

            //使用方式
            const nowTime = ITimer.getServerTime();
            const curItemNum = player.getItemNum(itemId);
            const drop = SDDrop.create();

            let dropInfo: string = null;
            let consumeNum = useNum;

            switch (itemConfig.useType) {
                case E_ItemUseType.RandomBox:
                case E_ItemUseType.DropId:
                    {
                        if (useNum <= 0) {
                            return ExceptionUtils.addMsgErrorInfo({
                                c: E_MsgCode.ItemUseNumError,
                                i: itemId,
                                useNum: useNum
                            });
                        }

                        if (itemConfig.useType === E_ItemUseType.DropId) {
                            consumeNum *= itemConfig.useValue_2;
                        }

                        //道具数量
                        if (curItemNum < consumeNum) {
                            return ExceptionUtils.addMsgErrorInfo({
                                c: E_MsgCode.ItemNotEnough,
                                i: itemId,
                                have: curItemNum,
                                need: consumeNum
                            });
                        }

                        //掉落配置
                        const dropList = CEDrop.getDropConfigListByGroupId(player, itemConfig.useValue_1, useNum);
                        if (!dropList) {
                            return ExceptionUtils.addMsgErrorInfo({
                                c: E_MsgCode.DropConfigNotFind,
                                i: itemConfig.useValue_1
                            });
                        }

                        //掉落
                        SDDrop.processDrop(player, dropList, drop);
                    }
                    break;

                case E_ItemUseType.SelectBox:
                    {
                        //参数合法性
                        if (!selList
                            || selList.length === 0
                            || selList.length % 2 !== 0) {
                            return ExceptionUtils.addMsgErrorInfo({
                                c: E_MsgCode.ParamError,
                                i: itemId
                            });
                        }

                        //道具数量
                        useNum = selList.length / 2;
                        if (curItemNum < useNum) {
                            return ExceptionUtils.addMsgErrorInfo({
                                c: E_MsgCode.ItemNotEnough,
                                i: itemId,
                                have: curItemNum,
                                need: useNum
                            });
                        }

                        //掉落
                        const id = SDDrop.processDropChoose(player, selList, drop);
                        if (id > 0) {
                            getLogger('excel').error('can not find CDDropChoose config with id = ' + id + '.');
                            return ExceptionUtils.addMsgErrorInfo({
                                c: E_MsgCode.DropChooseConfigNotFind,
                                i: id
                            });
                        }
                    }
                    break;

                case E_ItemUseType.Chapter:
                    {
                        const bs = player.battleStage;
                        const stageConfig = CDStage.getData(bs.hangUpStageId);
                        const passMinute = itemConfig.useValue_2 * 60 * useNum;      //useValue_2单位是小时
                        
                        switch (itemConfig.useValue_1) {
                            case 1:
                                {
                                    const v = Math.floor(stageConfig.outputExp * passMinute);
                                    if (v > 0){
                                        SDDrop.addDropInfoItem(E_ItemID.Exp, v, drop);
                                    }
                                }
                                break;
                                
                            case 2:
                                {
                                    const v = Math.floor(stageConfig.outputGold * passMinute);
                                    if (v > 0){
                                        SDDrop.addDropInfoItem(E_ItemID.Copper, v, drop);
                                    }
                                }
                                break;

                            case 3:
                                {
                                    const v = Math.floor(stageConfig.outputStone * passMinute);
                                    if (v > 0){
                                        SDDrop.addDropInfoItem(E_ItemID.Steel, v, drop);
                                    }
                                }
                                break;

                            default:
                                break;
                        }
                    }
                    break;

                default:
                    {
                        return ExceptionUtils.addMsgErrorInfo({
                            c: E_MsgCode.ItemUseTypeNotFind,
                            i: itemId
                        });
                    }
                    break;
            }

            //扣除道具
            SDItem.updateItemNum(player, itemId, -consumeNum, nowTime);
            dropInfo = SDDrop.giveDropToPlayer(player, drop);

            //返回成功
            return {
                c: 0,
                drop: dropInfo
            };
        });
    }
}