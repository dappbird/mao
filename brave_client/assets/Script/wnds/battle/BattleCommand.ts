import { IAsync } from "../../api/event/IAsync";
import { BinarySearch } from "../../api/math/BinarySearch";
import { E_TimeConfig } from "../../data/defs/com/E_TimeConfig";
import { E_ActorAttr } from "../../data/defs/server_fight/E_ActorAttr";
import { E_BattleNumUpdate, E_BattleRecordType, E_BRI_CommonCmd, E_BRI_CommonMain } from "../../data/defs/server_fight/E_BattleRecordType";
import { BattleRecordItem } from "../../data/struct/BattleRecordItem";
import { BriBlock } from "../../data/struct/BriBlock";
import { BriCommon } from "../../data/struct/BriCommon";
import { BriCrit } from "../../data/struct/BriCrit";
import { BriDodge } from "../../data/struct/BriDodge";
import { BriDribble } from "../../data/struct/BriDribble";
import { BriNumberUpdate } from "../../data/struct/BriNumberUpdate";
import { BriReleaseSkill } from "../../data/struct/BriReleaseSkill";
import { BriSkillEffectAdd } from "../../data/struct/BriSkillEffectAdd";
import { E_AsyncEvent } from "../../game/E_AsyncEvent";
import { ClientBattleData, E_ClientBattleDataAttr } from "./data/ClientBattleData";


/**
 * 战斗指令
 */
export abstract class BattleCommand {

    /**动画播放速度 */
    public static aniPlaySpeed = 1;


    /**
     * 处理战斗指令
     * @param bd 
     * @param dt
     */
    public static process(bd: ClientBattleData, dt: number): void {

        const bdAttrs = bd.attrs;
        const play = bdAttrs[E_ClientBattleDataAttr.PlayTime];
        const pass = bdAttrs[E_ClientBattleDataAttr.PassTime];

        //调节速度
        {
            this.aniPlaySpeed = bd.attrs[E_ClientBattleDataAttr.PlaySpeed];
            const delay = pass - play;
            let scale = 1;

            if (delay >= E_TimeConfig.Second * 6) {
                scale = 1.3;
            }
            else if (delay >= E_TimeConfig.Second * 4) {
                scale = 1.2;
            }
            else if (delay >= E_TimeConfig.Second * 2) {
                scale = 1.1;
            }

            if (scale !== 1) {
                dt *= scale;
                this.aniPlaySpeed *= scale;
            }
        }

        const ks = bd.db.record.getFrameKeys();
        const vs = bd.db.record.getFrameValues();

        let idx = BinarySearch.getInsertIndex(ks, play);
        if (BinarySearch.findEqualWhenInsert) {
            idx++;
        }

        const endTime = Math.min(play + dt, pass);

        while (idx < ks.length && ks[idx] <= endTime) {
            const cmdList = vs[idx++].getItemValues();
            for (let i = 0, len = cmdList.length; i < len; i++) {
                const cmd = cmdList[i];
                this.processBri(cmd);
            }
        }

        bdAttrs[E_ClientBattleDataAttr.PlayTime] = endTime;
    }


    /**
     * 处理指令
     * @param cmd 
     */
    protected static processBri(cmd: BattleRecordItem): void {
        switch (cmd.briType) {
            default:
                console.error(`can not process battle cmd ${cmd.briType}.`);
                break;

            case E_BattleRecordType.Common:
                {
                    const com = BriCommon.create().parse(cmd.content);
                    this.processCommonCmd(com);
                    com.destroy();
                }
                break;

            case E_BattleRecordType.NumberUpdate:
                {
                    const com = BriNumberUpdate.create().parse(cmd.content);
                    this.processNumberUpdate(com);
                    com.destroy();
                }
                break;

            case E_BattleRecordType.ReleaseSkill:
                {
                    const bri = BriReleaseSkill.create().parse(cmd.content);
                    IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.BattleActorReleaseSkill),
                        bri.actorId, bri.skillId, bri.skillConfigId, bri.dribble);
                    bri.destroy();
                }
                break;

            case E_BattleRecordType.SkillEffectAdd:
                {
                    const bri = BriSkillEffectAdd.create().parse(cmd.content);
                    const base = bri.base;
                    IAsync.dispatch(
                        IAsync.getEventId(E_AsyncEvent.BattleAddSkillEffect),
                        base.sendActorId,
                        base.recvActorId,
                        base.skillId,
                        base.skillConfigId,
                        base.effectId,
                        base.effectConfigId
                    );
                    bri.destroy();
                }
                break;

            case E_BattleRecordType.Dribble:
                {
                    const bri = BriDribble.create().parse(cmd.content);
                    const base = bri.base;
                    IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.BattleDribble), base.sendActorId, bri.dribbleCount, bri.effectType);
                    bri.destroy();
                }
                break;

            case E_BattleRecordType.Dodge:
                {
                    const bri = BriDodge.create().parse(cmd.content);
                    const base = bri.base;
                    IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.BattleDodge), base.recvActorId);
                    bri.destroy();
                }
                break;

            case E_BattleRecordType.Block:
                {
                    const bri = BriBlock.create().parse(cmd.content);
                    const base = bri.base;
                    IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.BattleBlock), base.recvActorId, bri.ratio / 10000);
                    bri.destroy();
                }
                break;

            case E_BattleRecordType.Crit:
                {
                    const bri = BriCrit.create().parse(cmd.content);
                    const base = bri.base;
                    IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.BattleCrit), base.sendActorId, bri.crit / 10000);
                    bri.destroy();
                }
                break;
        }
    }


    /**
     * 通用数值更新指令
     * @param cmd 
     */
    private static processNumberUpdate(cmd: BriNumberUpdate): void {
        switch (cmd.attrType) {
            default:
                console.error(`can not process battle number update cmd with attrType = ${cmd.attrType}.`);
                break;

            case E_BattleNumUpdate.Attr:
                {
                    switch (cmd.numType) {
                        default:
                            console.error(`can not process battle number update attr cmd with numType = ${cmd.numType}.`);
                            break;

                        case E_ActorAttr.Hp:
                            {
                                IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.BattleActorHpUpdate),
                                    cmd.actorId, cmd.curv, cmd.maxv, cmd.updatev, cmd.fromType, cmd.param);
                            }
                            break;

                        case E_ActorAttr.Mana:
                            {
                                IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.BattleActorManaUpdate),
                                    cmd.actorId, cmd.curv, cmd.maxv, cmd.updatev);
                            }
                            break;
                    }
                }
                break;

            // case E_BattleNumUpdate.DpNum:
            //     {

            //     }
            //     break;
        }
    }


    /**
     * 通用指令
     * @param cmd 
     */
    private static processCommonCmd(cmd: BriCommon): void {
        switch (cmd.type) {
            default:
                console.error(`can not process battle common cmd with type = ${cmd.type}.`);
                break;

            case E_BRI_CommonMain.Battle:
                {
                    switch (cmd.cmd) {
                        default:
                            console.error(`can not process battle common Battle with cmd = ${cmd.cmd}.`);
                            break;

                        case E_BRI_CommonCmd.Complete:
                            IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.BattleNodeFightComplete), cmd.numv === 1);
                            break;

                        case E_BRI_CommonCmd.Update:
                            IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.BattleAttrsUpdate), cmd.id, cmd.numv);
                            break;
                    }
                }
                break;

            case E_BRI_CommonMain.Actor:
                {
                    switch (cmd.cmd) {
                        default:
                            console.error(`can not process battle common Actor with cmd = ${cmd.cmd}.`);
                            break;

                        case E_BRI_CommonCmd.Dead:
                            IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.BattleActorDead), cmd.id);
                            break;

                        case E_BRI_CommonCmd.Destroy:
                            IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.BattleActorDestroy), cmd.id);
                            break;
                    }
                }
                break;

            case E_BRI_CommonMain.SkillEffect:
                {
                    switch (cmd.cmd) {
                        default:
                            console.error(`can not process battle common SkillEffect with cmd = ${cmd.cmd}.`);
                            break;

                        case E_BRI_CommonCmd.Active:
                            IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.BattleActiveSkillEffect), cmd.id, true, cmd.numv);
                            break;

                        case E_BRI_CommonCmd.Native:
                            IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.BattleActiveSkillEffect), cmd.id, false, cmd.numv);
                            break;

                        case E_BRI_CommonCmd.Destroy:
                            IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.BattleDestroySkillEffect), cmd.id);
                            break;

                        case E_BRI_CommonCmd.EndTimeUpdate:
                            IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.BattleUpdateSkillEffectEndTime), cmd.id, cmd.numv);
                            break;
                    }
                }
                break;

            case E_BRI_CommonMain.Shield:
                {
                    switch (cmd.cmd) {
                        default:
                            console.error(`can not process battle common Shield with cmd = ${cmd.cmd}.`);
                            break;

                        case E_BRI_CommonCmd.Active:
                            IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.BattleShieldStatusUpdate), cmd.id, cmd.numv === 1);
                            break;

                        case E_BRI_CommonCmd.RecvDmg:
                            IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.BattleShieldRecvDmg), cmd.id, cmd.numv);
                            break;
                    }
                }
                break;

            case E_BRI_CommonMain.RandomEvent:
                {
                    switch (cmd.cmd) {
                        default:
                            console.error(`can not process battle common RandomEvent with cmd = ${cmd.cmd}.`);
                            break;

                        case E_BRI_CommonCmd.Active:
                            IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.BattleRandomEventActive), cmd.id, cmd.numv);
                            break;

                        case E_BRI_CommonCmd.Native:
                            IAsync.dispatch(IAsync.getEventId(E_AsyncEvent.BattleRandomEventNative), cmd.id, cmd.numv);
                            break;
                    }
                }
                break;

        }
    }
}