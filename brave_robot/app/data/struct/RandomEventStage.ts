import { Byte } from '../../api/io/Byte';
import { ITimer } from '../../api/timer/ITimer';
import { IAsync } from '../../api/event/IAsync';



/**随机事件详情-关卡属性枚举*/
export const enum E_RandomEventStage {
	/**关卡id*/
	STAGE_ID = 0,
	/**关卡事件id*/
	EVENT_ID = 1,
	/**击杀小怪数量*/
	KILLED = 2,
	/**枚举数量*/
	EnumCount = 3
}


/**随机事件详情-关卡*/
export class RandomEventStage {
	/**事件ID*/
	public static readonly EVENT_ID = 'STRUCT_DATA_RANDOM_EVENT_STAGE_EVENT_ID';
	/**整体更新事件ID（部分只需要监听整体变化）*/
	public static readonly TOTAL_EVENT_ID = 'STRUCT_DATA_RANDOM_EVENT_STAGE_TOTAL_EVENT_ID';
	/**缓存池*/
	private static POOL: RandomEventStage[] = [];

	/**创建入口*/
	public static create(json?: string): RandomEventStage {
		const c = this.POOL.pop() || new RandomEventStage();
		c._destroyed = false;
		c.resetProperty();
		if (json) {
			c.parse(json);
		}
		return c;
	}


	/**已释放*/
	protected _destroyed = false;
	/**关卡id (uint32)*/
	protected _stageId: number;
	/**关卡事件id (uint32)*/
	protected _eventId: number;
	/**击杀小怪数量 (uint16)*/
	protected _killed: number;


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
		if (RandomEventStage.POOL.indexOf(this) === -1) {
			RandomEventStage.POOL.push(this);
		}
	}

	/**关卡id*/
	public get stageId() {
		return this._stageId;
	}


	/**关卡id*/
	public set stageId(v: number) {
		this._stageId = v;
	}


	/**关卡事件id*/
	public get eventId() {
		return this._eventId;
	}


	/**关卡事件id*/
	public set eventId(v: number) {
		this._eventId = v;
	}


	/**击杀小怪数量*/
	public get killed() {
		return this._killed;
	}


	/**击杀小怪数量*/
	public set killed(v: number) {
		this._killed = v;
	}



	/**通过枚举获取值*/
	public getV(k: E_RandomEventStage): any {
		switch (k) {
			case E_RandomEventStage.STAGE_ID: return this._stageId;
			case E_RandomEventStage.EVENT_ID: return this._eventId;
			case E_RandomEventStage.KILLED: return this._killed;
			default: return null;
		}
	}


	/**通过枚举设置值*/
	public setV(k: E_RandomEventStage, v: any): void {
		switch (k) {
			case E_RandomEventStage.STAGE_ID: this._stageId = v; break;
			case E_RandomEventStage.EVENT_ID: this._eventId = v; break;
			case E_RandomEventStage.KILLED: this._killed = v; break;
			default: break;
		}
	}


	/**初始化*/
	public resetProperty(fromDestroy = false): void {
		//关卡id
		this._stageId = 0;
		//关卡事件id
		this._eventId = 0;
		//击杀小怪数量
		this._killed = 0;
	}


	/**序列化*/
	public stringify(toString: boolean): string | any {
		const json: any = {};
		if (this._stageId) {
			json.stageId = this._stageId;
		}
		if (this._eventId) {
			json.eventId = this._eventId;
		}
		if (this._killed) {
			json.killed = this._killed;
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
		if (json.stageId) {
			this._stageId = json.stageId;
		}
		if (json.eventId) {
			this._eventId = json.eventId;
		}
		if (json.killed) {
			this._killed = json.killed;
		}
		return this;
	}


	/**序列化-二进制*/
	public toBytes(byte: Byte): void {
		if (!byte) {
			return;
		}
		byte.writeUint32(this._stageId);
		byte.writeUint32(this._eventId);
		byte.writeUint16(this._killed);
	}


	/**反序列化-二进制*/
	public fromBytes(byte: Byte): this {
		this.resetProperty();
		if (!byte) {
			return;
		}
		this._stageId = byte.readUint32();
		this._eventId = byte.readUint32();
		this._killed = byte.readUint16();
		return this;
	}


	/**克隆*/
	public clone(): RandomEventStage {
		const byte = Byte.createFromPool();
		this.toBytes(byte);
		byte.pos = 0;
		const clonev = RandomEventStage.create().fromBytes(byte);
		Byte.recoverToPool(byte);
		return clonev;
	}


	/**处理更新*/
	public processUpdate(jsonv: string): void {
		if (!jsonv) {
			return;
		}

		const eventID = RandomEventStage.EVENT_ID;
		const us = JSON.parse(jsonv);

		for (let i = 0, len = us.length; i < len;) {
			const idx = us[i];
			//关卡id
			if (idx === E_RandomEventStage.STAGE_ID) {
				const oldv = this._stageId;
				this._stageId = us[i + 1];
				IAsync.dispatch(eventID, idx, this._stageId, oldv);
				i += 2;
				continue;
			}
			//关卡事件id
			if (idx === E_RandomEventStage.EVENT_ID) {
				const oldv = this._eventId;
				this._eventId = us[i + 1];
				IAsync.dispatch(eventID, idx, this._eventId, oldv);
				i += 2;
				continue;
			}
			//击杀小怪数量
			if (idx === E_RandomEventStage.KILLED) {
				const oldv = this._killed;
				this._killed = us[i + 1];
				IAsync.dispatch(eventID, idx, this._killed, oldv);
				i += 2;
				continue;
			}

			console.error('[Struct Data] can not find enum in RandomEventStage with idx = ' + idx + ', version maybe wrong.')
		}

		//全更事件
		ITimer.callLater(this, this.dispatchTotalUpdate);
	}


	/**比对不一致结果*/
	public getCompareInfo(other: RandomEventStage): string {
		if (!other) {
			return null;
		}

		const updates: any[] = [];

		if (this._stageId !== other._stageId) {
			updates.push(E_RandomEventStage.STAGE_ID, this._stageId);
		}
		if (this._eventId !== other._eventId) {
			updates.push(E_RandomEventStage.EVENT_ID, this._eventId);
		}
		if (this._killed !== other._killed) {
			updates.push(E_RandomEventStage.KILLED, this._killed);
		}

		const jsonv = updates.length === 0 ? null : JSON.stringify(updates);
		return jsonv;
	}


	/**全部更新*/
	protected dispatchTotalUpdate(): void {
		IAsync.dispatch(RandomEventStage.TOTAL_EVENT_ID, this.getV(0));
	}

}
