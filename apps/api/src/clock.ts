import {Injectable} from '@nestjs/common';
/** Server clock; tests may replace this provider without accepting client timestamps. */
@Injectable()
export class Clock {now():Date{return new Date();}}
