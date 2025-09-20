import { Byte } from '../../api/io/Byte';
import { ITimer } from '../../api/timer/ITimer';
import { IAsync } from '../../api/event/IAsync';



/**任务状态属性枚举*/
export const enum E_MissionStatus {
	/**已领取*/
	IS_GET_REWARD = 0,
	/**枚举数量*/
	EnumCount = 1
}


/**任务状态*/
export class MissionStatus {
	/**事件ID*/
	public static readonly EVENT_ID = 'STRUCT_DATA_MISSION_STATUS_EVENT_ID';
	/**整体更新事件ID（部分只需要监听整体变化）*/
	public static readonly TOTAL_EVENT_ID = 'STRUCT_DATA_MISSION_STATUS_TOTAL_EVENT_ID';
	/**缓存池*/
	private static POOL: MissionStatus[] = [];

	/**创建入口*/
	public static create(json?: string): MissionStatus {
		const c = this.POOL.pop() || new MissionStatus();
		c._destroyed = false;
		c.resetProperty();
		if (json) {
			c.parse(json);
		}
		return c;
	}


	/**已释放*/
	protected _destroyed = false;
	/**已领取*/
	protected _isGetReward: boolean;


	/**构建函数-私有，防止外部创建*/
	private constructor() {
	}


	/**释放*/
	public destroy(): void {
		if (this._destroyed) {
			return;
		}
		this._destroyed = true;
		this.resetProperty(true);
		if (MissionStatus.POOL.indexOf(this) === -1) {
			MissionStatus.POOL.push(this);
		}
	}

	/**已领取*/
	public get isGetReward() {
		return this._isGetReward;
	}


	/**已领取*/
	public set isGetReward(v: boolean) {
		this._isGetReward = v;
	}



	/**通过枚举获取值*/
	public getV(k: E_MissionStatus): any {
		switch (k) {
			case E_MissionStatus.IS_GET_REWARD: return this._isGetReward;
			default: return null;
		}
	}


	/**通过枚举设置值*/
	public setV(k: E_MissionStatus, v: any): void {
		switch (k) {
			case E_MissionStatus.IS_GET_REWARD: this._isGetReward = v; break;
			default: break;
		}
	}


	/**初始化*/
	public resetProperty(fromDestroy = false): void {
		//已领取
		this._isGetReward = false;
	}


	/**序列化*/
	public stringify(toString: boolean): string | any {
		const json: any = {};
		if (this._isGetReward) {
			json.isGetReward = this._isGetReward;
		}

		return toString ? JSON.stringify(json) : json;
	}


	/**反序列化*/
	public parse(jsonv: string | any): this {
		this.resetProperty();
		if (!jsonv) {
			return this;
		}
		const json = typeof (jsonv) === 'string' ? JSON.parse(jsonv) : jsonv;
		if (json.isGetReward) {
			this._isGetReward = json.isGetReward;
		}
		return this;
	}


	/**序列化-二进制*/
	public toBytes(byte: Byte): void {
		if (!byte) {
			return;
		}
		byte.writeBool(this._isGetReward);
	}


	/**反序列化-二进制*/
	public fromBytes(byte: Byte): this {
		this.resetProperty();
		if (!byte) {
			return;
		}
		this._isGetReward = byte.readBool();
		return this;
	}


	/**克隆*/
	public clone(): MissionStatus {
		const byte = Byte.createFromPool();
		this.toBytes(byte);
		byte.pos = 0;
		const clonev = MissionStatus.create().fromBytes(byte);
		Byte.recoverToPool(byte);
		return clonev;
	}


	/**处理更新*/
	public processUpdate(jsonv: string): void {
		if (!jsonv) {
			return;
		}

		const eventID = MissionStatus.EVENT_ID;
		const us = JSON.parse(jsonv);

		for (let i = 0, len = us.length; i < len;) {
			const idx = us[i];
			//已领取
			if (idx === E_MissionStatus.IS_GET_REWARD) {
				const oldv = this._isGetReward;
				this._isGetReward = us[i + 1];
				IAsync.dispatch(eventID, idx, this._isGetReward, oldv);
				i += 2;
				continue;
			}

			console.error('[Struct Data] can not find enum in MissionStatus with idx = ' + idx + ', version maybe wrong.')
		}

		//全更事件
		ITimer.callLater(this, this.dispatchTotalUpdate);
	}


	/**比对不一致结果*/
	public getCompareInfo(other: MissionStatus): string {
		if (!other) {
			return null;
		}

		const updates: any[] = [];

		if (this._isGetReward !== other._isGetReward) {
			updates.push(E_MissionStatus.IS_GET_REWARD, this._isGetReward);
		}

		const jsonv = updates.length === 0 ? null : JSON.stringify(updates);
		return jsonv;
	}


	/**全部更新*/
	protected dispatchTotalUpdate(): void {
		IAsync.dispatch(MissionStatus.TOTAL_EVENT_ID, this.getV(0));
	}

}
