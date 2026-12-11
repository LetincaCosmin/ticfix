import {test} from 'node:test';
import assert from 'node:assert/strict';
import {appointmentCalendarFile} from '../src/lib/appointment-calendar.ts';
test('calendar export preserves UTC duration and safely escapes/folds Romanian text',()=>{
 const text=appointmentCalendarFile({id:'id-1',startsAt:'2030-06-03T06:00:00.000Z',durationMinutes:45,businessName:'Nume, test;',serviceName:'Îngrijire '.repeat(20),address:'Adresă\nStrada 1'});
 assert.ok(text.includes('DTSTART:20300603T060000Z\r\nDTEND:20300603T064500Z'));
 assert.ok(text.includes('LOCATION:Adresă\\nStrada 1'));
 for(const line of text.split('\r\n'))assert.ok(Buffer.byteLength(line)<=75);
 assert.ok(text.replaceAll('\r\n ','').includes('Nume\\, test\\;'));
});
